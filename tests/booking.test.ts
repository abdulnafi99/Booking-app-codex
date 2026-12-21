import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handle } from '../server/actions.ts'
import { Store, transaction } from '../server/database.ts'
import { seed } from '../server/seed.ts'
import { dateMY, day, slots, schedule, atMY } from '../shared.ts'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
const data = seed()
const person = (uid: string) => ({ uid, email: uid + '@example.com' })
const tomorrow = dateMY(Date.now() + day)
const args = {
  shop: 'shop0',
  staff: 'p0',
  service: 's0',
  date: tomorrow,
  time: '09:00',
  price: 35,
  minutes: 30,
}
async function perform(uid: string, action: string, p: Record<string, unknown> = {}) {
  const db = new Store(undefined, data)
  const result = await handle(db, person(uid), action, p)
  db.flush()
  return result
}
test('Malaysia time, breaks, work days, adjacent slots', () => {
  const now = atMY(tomorrow, '09:01')
  const times = slots(
    { ...schedule, id: 'p1', name: 'A' },
    tomorrow,
    45,
    [{ id: 'b', from: 600, to: 660 }],
    now,
  )
  for (const t of ['09:00', '09:30', '10:45', '12:30', '13:45', '19:30']) assert(!times.includes(t), t)
  for (const t of ['09:15', '11:00', '12:15', '14:00', '19:15']) assert(times.includes(t), t)
  assert.equal(slots({ ...schedule, days: [], id: 'p1', name: 'A' }, tomorrow, 30, []).length, 0)
})
test('Access control, cancellation and lock release', async () => {
  const id = await perform('guest', 'book', args)
  await assert.rejects(perform('guest', 'book', { ...args, time: '09:15' }))
  await assert.rejects(perform('owner1', 'status', { ...args, id, status: 'Disahkan' }))
  await assert.rejects(perform('guest', 'manage', { ...args, op: 'pro' }))
  await assert.rejects(perform('guest', 'profile', { name: 'A', phone: '0123456789', consent: false }))
  await assert.rejects(perform('owner1', 'services', { ...args, name: 'A' }))
  await perform('owner0', 'status', { ...args, id, status: 'Disahkan' })
  await perform('guest', 'status', { ...args, id, status: 'Dibatalkan' })
  await perform('guest', 'book', { ...args, time: '09:15' })
  await perform('guest', 'book', { ...args, staff: 'p1' })
  await perform('owner0', 'shop', { ...data.shops.shop0, shop: 'shop0', hours: 168 })
  const b = await perform('guest', 'book', { ...args, time: '15:00' })
  await assert.rejects(perform('guest', 'status', { ...args, id: b, status: 'Dibatalkan' }))
})
test('Free limit and trial reset', async () => {
  await perform('admin', 'manage', { shop: 'shop0', op: 'free' })
  const create = () =>
    perform('owner0', 'services', { shop: 'shop0', name: 'Service', price: 20, minutes: 40 })
  while (data.shops.shop0.services.length < 10) await create()
  await assert.rejects(create())
  await perform('admin', 'manage', { shop: 'shop0', op: 'trial' })
  await create()
})
test(
  'Firestore concurrency, security rules and tenant isolation',
  { skip: !process.env.FIRESTORE_EMULATOR_HOST },
  async () => {
    const projectId = 'demo-bookingkita'
    const database = getFirestore(initializeApp({ projectId }))
    const initial = seed()
    const key = crypto.randomUUID()
    const s = { ...initial.shops.shop0, id: key }
    await database.doc('shops/' + key).set(s)
    await database.doc('users/guest').set(initial.users.guest)
    await database.doc('admins/admin').set(initial.admins.admin)
    const attempt = (time: string) =>
      transaction('', (db) => handle(db, person('guest'), 'book', { ...args, time, shop: key }))
    const results = await Promise.allSettled([attempt('09:00'), attempt('09:15')])
    const wins = results.filter((r) => r.status === 'fulfilled')
    assert.equal(wins.length, 1, JSON.stringify(results))
    assert.match(
      String((results.find((r) => r.status === 'rejected') as PromiseRejectedResult).reason),
      /Slot/,
    )
    const bid = wins[0].value.result
    const { initializeApp: clientApp } = await import('firebase/app')
    const {
      connectFirestoreEmulator,
      getFirestore: clientDB,
      doc,
      getDoc,
      setDoc,
      terminate,
    } = await import('firebase/firestore')
    for (const uid of ['guest', 'owner0', 'owner1', 'admin']) {
      const db = clientDB(clientApp({ projectId }, uid))
      const [host, port] = process.env.FIRESTORE_EMULATOR_HOST!.split(':')
      connectFirestoreEmulator(db, host, +port, {
        mockUserToken: {
          sub: uid,
          email_verified: true,
          email: person(uid).email,
          firebase: { sign_in_provider: 'google.com', identities: {} },
        },
      })
      const booking = doc(db, 'bookings/' + bid)
      if (uid === 'owner1') await assert.rejects(getDoc(booking), /PERMISSION_DENIED|permission/i)
      else assert((await getDoc(booking)).exists())
      await assert.rejects(setDoc(booking, { status: 'Selesai' }), /PERMISSION_DENIED|permission/i)
      await assert.rejects(
        getDoc(doc(db, 'slotLocks/' + key + '_p0_' + tomorrow)),
        /PERMISSION_DENIED|permission/i,
      )
      await terminate(db)
    }
    await database.terminate()
  },
)

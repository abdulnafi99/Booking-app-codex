import { z } from 'zod'
import {
  atMY,
  defaults,
  day,
  slots,
  minutes,
  categories,
  plan,
  available,
  type Shop,
  type State,
  type Booking,
  type Profile,
} from '../shared.ts'
import type { Store } from './database.ts'
export class Problem extends Error {}
export function check(value: unknown, message = 'Akses ditolak.'): asserts value {
  if (!value) throw new Problem(message)
}
const text = z.string().trim().min(1).max(85)
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d -]{8,19}$/)
const id = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,128}$/)
  .refine((v) => !Object.hasOwn(Object.prototype, v))
const consent = z.literal(true)
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
const amount = z.number().min(0).max(99999).multipleOf(0.01)
const image = z
  .string()
  .max(650000)
  .regex(/^data:image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/|webp;base64,UklGR)[A-Za-z0-9+/]+=*$/)
const details = z.object({
  name: text,
  category: z.enum(categories),
  city: text,
  address: z.string().trim().min(3).max(240),
  hours: z.int().min(0).max(168),
  about: z.string().max(500),
  image: z.union([z.string().regex(/^\/\d{1,2}\.webp$/), image.max(260000)]),
})
const staff = z
  .object({
    name: text,
    open: time,
    close: time,
    pause: time.or(z.literal('')),
    resume: time.or(z.literal('')),
    days: z.array(z.int().min(0).max(6)).min(1).max(7),
  })
  .refine(
    (v) =>
      v.open < v.close &&
      ((!v.pause && !v.resume) || (v.open <= v.pause && v.pause < v.resume && v.resume <= v.close)),
  )
const service = z.object({ name: text, minutes: z.int().min(5).max(720), price: amount })
const uuid = () => crypto.randomUUID()
export type Actor = { uid: string; email: string }
export async function handle(db: Store, actor: Actor, action: string, p: Record<string, unknown>) {
  const { uid, email } = actor
  const settings = (await db.get('settings', 'main')) ?? defaults
  const user = uid ? await db.get('users', uid) : undefined
  const root = !!email && email === process.env.SUPER_ADMIN_EMAIL?.toLowerCase()
  const admin = !!uid && (root || !!(await db.get('admins', uid)))
  const now = Date.now()
  if (root && !(await db.get('admins', uid))) db.set('admins', uid, { id: uid, email })
  if (action === 'state') {
    const active = !settings.maintenance || admin
    const shops = active
      ? (await db.list('shops')).filter((s) => admin || s.owner === uid || !s.suspended)
      : []
    const mine = shops.filter((s) => s.owner === uid)
    const bookings =
      !user || !active
        ? []
        : admin
          ? await db.list('bookings')
          : [
              ...(await db.list('bookings', 'customer', uid)),
              ...(await Promise.all(mine.map((s) => db.list('bookings', 'shop', s.id)))).flat(),
            ]
    return {
      user: user ?? null,
      admin,
      settings: admin || mine.length ? settings : { ...settings, qr: '' },
      shops,
      bookings: [...new Map(bookings.map((b) => [b.id, b])).values()].sort((a, b) => b.start - a.start),
      notices: user ? (await db.list('notices', 'uid', uid)).sort((a, b) => b.at - a.at).slice(0, 50) : [],
      admins: admin ? await db.list('admins') : [],
      requests: admin
        ? await db.list('requests')
        : mine.length
          ? await db.list('requests', 'owner', uid)
          : [],
    } satisfies State
  }
  check(!settings.maintenance || admin, 'Penyelenggaraan sedang berlangsung.')
  if (action === 'profile') {
    check(uid && email)
    const fields = z.object({ name: text, phone, consent }).parse(p)
    const record: Profile = { ...fields, consent: now, email, id: uid, likes: user?.likes ?? [] }
    db.set('users', uid, record)
    return
  }
  if (action === 'settings') {
    check(admin)
    const fields = z
      .object({
        name: text,
        announcement: z.string().max(300),
        maintenance: z.boolean(),
        trial: z.int().min(0).max(365),
        price: amount,
        qr: image.or(z.literal('')),
      })
      .parse(p)
    db.set('settings', 'main', fields)
    return
  }
  if (action === 'admin') {
    check(admin)
    const account = (await db.list('users', 'email', z.email().parse(p.email).toLowerCase()))[0]
    check(account, 'Pengguna belum mendaftar profil.')
    check(
      account.id !== uid &&
        account.email !== process.env.SUPER_ADMIN_EMAIL?.toLowerCase() &&
        account.id !== 'admin',
    )
    db.set('admins', account.id, p.remove ? null : { id: account.id, email: account.email })
    return
  }
  if (action === 'register') {
    check(user)
    const fields = details.extend({ consent }).parse(p)
    check(!(await db.list('shops', 'owner', uid)).length, 'Akaun ini sudah mempunyai kedai.')
    const shop = uuid()
    db.set('shops', shop, {
      ...fields,
      id: shop,
      owner: uid,
      plan: 'trial',
      until: now + settings.trial * day,
      featured: false,
      suspended: false,
      services: [],
      staff: [],
      ...{ consent: now },
    })
    db.notify(
      uid,
      'Pendaftaran kedai berjaya',
      fields.name + ' · Tambahkan servis dan jadual staf untuk membuka tempahan.',
    )
    for (const a of await db.list('admins'))
      db.notify(a.id, 'Kedai baharu', fields.name + ' telah didaftarkan.')
    return shop
  }
  if (action === 'read') {
    check(user)
    for (const n of (await db.list('notices', 'uid', uid))
      .filter((n) => !n.read)
      .sort((a, b) => b.at - a.at)
      .slice(0, 50))
      db.set('notices', n.id, { ...n, read: true })
    return
  }
  const s = await db.get('shops', id.parse(p.shop))
  check(s, 'Kedai tidak ditemui.')
  const owner = s.owner === uid
  if (action === 'manage') {
    check(admin)
    const op = z.enum(['featured', 'suspend', 'delete', 'free', 'trial', 'pro']).parse(p.op)
    if (op === 'delete') {
      check(
        !(await db.list('bookings', 'shop', s.id)).some((b) => ['Menunggu', 'Disahkan'].includes(b.status)),
        'Batalkan atau selesaikan semua tempahan aktif dahulu.',
      )
      db.set('shops', s.id, null)
      for (const r of await db.list('requests', 'shop', s.id)) db.set('requests', r.id, null)
      return
    }
    if (op === 'featured') s.featured = !s.featured
    else if (op === 'suspend') s.suspended = !s.suspended
    else {
      s.plan = op
      s.until = op === 'free' ? 0 : now + (op === 'pro' ? 30 : settings.trial) * day
    }
    db.set('shops', s.id, s)
    db.notify(s.owner, 'Status kedai dikemas kini', s.name)
    return
  }
  if (action === 'review') {
    check(admin)
    const r = await db.get('requests', id.parse(p.id))
    check(r?.shop === s.id && r.status === 'Menunggu', 'Permohonan sudah diproses.')
    if (z.boolean().parse(p.approve)) {
      r.status = 'Diluluskan'
      s.until = Math.max(now, s.plan === 'pro' ? s.until : 0) + 30 * day
      s.plan = 'pro'
      db.set('shops', s.id, s)
    } else {
      r.status = 'Ditolak'
      r.note = z.string().trim().min(1).max(300).parse(p.note)
    }
    db.set('requests', r.id, r)
    db.notify(s.owner, 'Studio Pro · ' + r.status, r.note || s.name + ' kini aktif dengan Studio Pro.')
    return
  }
  if (action === 'status') {
    check(user)
    const b = await db.get('bookings', id.parse(p.id))
    check(b?.shop === s.id)
    const status = z.enum(['Dibatalkan', 'Disahkan', 'Selesai']).parse(p.status)
    check(
      (owner && !s.suspended) ||
        admin ||
        (b.customer === uid && status === 'Dibatalkan' && b.start - now >= b.hours * 3600000),
      'Had masa pembatalan telah berlalu atau akses ditolak.',
    )
    check(
      (b.status === 'Menunggu' && status !== 'Selesai') ||
        (b.status === 'Disahkan' && status !== 'Disahkan'),
      'Status ini tidak lagi tersedia.',
    )
    const key = [s.id, b.staff, b.date].join('_')
    if (status === 'Dibatalkan') {
      const lock = await db.get('slotLocks', key)
      if (lock) db.set('slotLocks', key, { locks: lock.locks.filter((l) => l.id !== b.id) })
    }
    db.set('bookings', b.id, { ...b, status })
    for (const recipient of new Set([s.owner, b.customer]))
      db.notify(recipient, 'Tempahan ' + status.toLowerCase(), b.store + ' · ' + b.date + ' ' + b.time)
    return
  }
  check(!s.suspended, 'Kedai ini digantung.')
  if (action === 'slots' || action === 'book') {
    const date = z.iso.date().parse(p.date)
    const person = s.staff.find((x) => x.id === p.staff)
    const item = available(s).find((x) => x.id === p.service)
    check(person && item, 'Servis atau staf tidak lagi tersedia.')
    // One document per staff member per date. Firestore retries conflicting reads.
    const key = [s.id, person.id, date].join('_')
    const { locks } = (await db.get('slotLocks', key)) ?? { locks: [] }
    const times = slots(person, date, item.minutes, locks)
    if (action === 'slots') return times
    check(user)
    const t = time.parse(p.time)
    check(times.includes(t), 'Slot tidak lagi tersedia. Pilih masa lain.')
    check(item.price === p.price && item.minutes === p.minutes, 'Servis berubah. Semak butiran terkini.')
    const b: Booking = {
      id: uuid(),
      shop: s.id,
      store: s.name,
      customer: uid,
      name: user.name,
      phone: user.phone,
      service: item,
      staff: person.id,
      stylist: person.name,
      date,
      time: t,
      start: atMY(date, t),
      hours: s.hours,
      status: 'Menunggu',
    }
    db.set('slotLocks', key, {
      locks: [...locks, { id: b.id, from: minutes(t), to: minutes(t) + item.minutes }],
    })
    db.set('bookings', b.id, b)
    for (const recipient of new Set([s.owner, uid]))
      db.notify(recipient, 'Tempahan baharu', s.name + ' · ' + date + ' ' + t)
    return b.id
  }
  check(user)
  if (action === 'like') {
    db.set('users', uid, {
      ...user,
      likes: user.likes.includes(s.id) ? user.likes.filter((x) => x !== s.id) : [...user.likes, s.id],
    })
    return
  }
  check(owner)
  if (action === 'apply') {
    const fields = z.object({ name: text, phone, store: text, receipt: image }).parse(p)
    check(settings.qr, 'Kod QR belum disediakan oleh admin.')
    check(
      !(await db.list('requests', 'shop', s.id)).some((r) => r.status === 'Menunggu'),
      'Permohonan masih dalam semakan.',
    )
    const key = uuid()
    db.set('requests', key, {
      ...fields,
      owner: uid,
      id: key,
      shop: s.id,
      status: 'Menunggu',
      note: '',
      at: now,
      price: settings.price,
    })
    db.notify(uid, 'Permohonan Studio Pro', s.name + ' · Menunggu semakan.')
    for (const a of await db.list('admins')) db.notify(a.id, 'Permohonan Studio Pro', s.name)
    return
  }
  if (action === 'shop') Object.assign(s, details.parse(p))
  else if (action === 'services' || action === 'staff') {
    const rows = s[action]
    const key = p.id ? id.parse(p.id) : uuid()
    const index = rows.findIndex((v) => v.id === key)
    if (p.id) check(index !== -1, 'Rekod tidak ditemui.')
    if (p.remove) {
      check(index >= 0)
      if (action === 'staff')
        check(
          !(await db.list('bookings', 'shop', s.id)).some(
            (b) => b.staff === key && ['Menunggu', 'Disahkan'].includes(b.status),
          ),
          'Staf ini mempunyai tempahan aktif.',
        )
      rows.splice(index, 1)
    } else {
      if (action === 'services' && index === -1)
        check(plan(s) !== 'free' || rows.length < 10, 'Had 10 servis. Aktifkan Studio Pro.')
      const entry = { ...(action === 'services' ? service : staff).parse(p), id: key }
      rows[index === -1 ? rows.length : index] = entry
    }
  } else throw new Problem('Tindakan tidak dikenali.')
  db.set('shops', s.id, s)
}

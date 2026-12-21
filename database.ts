import { getFirestore, type Transaction } from 'firebase-admin/firestore'
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs'
import type { Profile, Booking, Shop, Lock, Settings, RequestPro, Notice } from '../shared.ts'
import type { PushSubscription } from 'web-push'
import { seed } from './seed.ts'
type Tables = {
  users: Profile
  bookings: Booking
  shops: Shop
  slotLocks: { locks: Lock[] }
  settings: Settings
  requests: RequestPro
  notices: Notice
  admins: { id: string; email: string }
  push: { id: string; uid: string; subscription: PushSubscription }
}
type Table = keyof Tables
type Memory = Partial<{ [K in Table]: Record<string, Tables[K]> }>
export class Store {
  private writes: (() => void)[] = []
  events: Notice[] = []
  constructor(
    private tx?: Transaction,
    private data?: Memory,
  ) {}
  async get<K extends Table>(k: K, id: string): Promise<Tables[K] | undefined> {
    if (this.data) return this.data[k]?.[id]
    return (await this.tx!.get(getFirestore().collection(k).doc(id))).data() as Tables[K] | undefined
  }
  async list<K extends Table>(k: K, key?: keyof Tables[K] & string, value?: string): Promise<Tables[K][]> {
    if (this.data)
      return (Object.values(this.data[k] ?? {}) as Tables[K][]).filter((r) => !key || r[key] === value)
    const ref = getFirestore().collection(k)
    return (await this.tx!.get(key ? ref.where(key, '==', value) : ref)).docs.map(
      (d) => d.data() as Tables[K],
    )
  }
  set<K extends Table>(k: K, id: string, value: Tables[K] | null) {
    this.writes.push(() => {
      if (this.data) {
        const row: Record<string, unknown> = (this.data[k] ??= {})
        if (value) row[id] = value
        else delete row[id]
      } else {
        const ref = getFirestore().collection(k).doc(id)
        if (value) this.tx!.set(ref, value)
        else this.tx!.delete(ref)
      }
    })
  }
  notify(uid: string, title: string, body: string) {
    const event = { id: crypto.randomUUID(), uid, title, body, at: Date.now(), read: false }
    this.events.push(event)
    this.set('notices', event.id, event)
  }
  flush() {
    this.writes.forEach((write) => write())
    return this.writes.length
  }
}
let queue = Promise.resolve()
export async function transaction<T>(demo: string, fn: (db: Store) => Promise<T>) {
  if (!demo)
    return getFirestore().runTransaction(async (tx) => {
      const db = new Store(tx)
      const result = await fn(db)
      db.flush()
      return { result, events: db.events }
    })
  // Serialize demo requests in one process. Each browser has a separate dataset.
  const previous = queue
  let release!: () => void
  queue = new Promise<void>((r) => (release = r))
  await previous
  try {
    if (!/^[a-f0-9-]{36}$/.test(demo)) throw new Error('Demo ID')
    mkdirSync('.data', { recursive: true })
    const file = '.data/' + demo + '.json'
    const data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : seed()
    const db = new Store(undefined, data)
    const result = await fn(db)
    if (db.flush() || !existsSync(file)) {
      writeFileSync(file + '.tmp', JSON.stringify(data), { mode: 0o600 })
      renameSync(file + '.tmp', file)
    }
    return { result, events: db.events }
  } finally {
    release()
  }
}

import type { Firestore, Transaction } from 'firebase-admin/firestore'
import type { Profile, Booking, Shop, Lock, Settings, RequestPro, Notice } from '../shared.js'
import type { PushSubscription } from 'web-push'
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
export type Memory = Partial<{ [K in Table]: Record<string, Tables[K]> }>
export class Store {
  private writes: (() => void)[] = []
  events: Notice[] = []
  constructor(
    private tx?: Transaction,
    private data?: Memory,
    private firestore?: Firestore,
  ) {}
  async get<K extends Table>(k: K, id: string): Promise<Tables[K] | undefined> {
    if (this.data) return this.data[k]?.[id]
    return (await this.tx!.get(this.firestore!.collection(k).doc(id))).data() as Tables[K] | undefined
  }
  async list<K extends Table>(k: K, key?: keyof Tables[K] & string, value?: string): Promise<Tables[K][]> {
    if (this.data)
      return (Object.values(this.data[k] ?? {}) as Tables[K][]).filter((r) => !key || r[key] === value)
    const ref = this.firestore!.collection(k)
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
        const ref = this.firestore!.collection(k).doc(id)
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

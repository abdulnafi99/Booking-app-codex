import { getFirestore, type Transaction } from 'firebase-admin/firestore'
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs'
import { seed } from './seed.js'
import { Store } from './store.js'
export { Store }
let queue = Promise.resolve()
export async function transaction<T>(demo: string, fn: (db: Store) => Promise<T>) {
  if (!demo)
    return getFirestore().runTransaction(async (tx) => {
      const db = new Store(tx, undefined, getFirestore())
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

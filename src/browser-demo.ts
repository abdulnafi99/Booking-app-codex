import { seed } from '../server/seed'
import { Store, type Memory } from '../server/store'
import { handle, Problem } from '../server/actions'
import { ZodError } from 'zod'

// A single IndexedDB transaction keeps competing demo tabs consistent.
// No personal details or files leave this browser.
const open = new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open('bookingkita-demo', 1)
  request.onupgradeneeded = () => request.result.createObjectStore('sandbox')
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

export async function demoApi<T>(uid: string, action: string, body: unknown): Promise<T> {
  const database = await open
  return new Promise((resolve, reject) => {
    const tx = database.transaction('sandbox', 'readwrite')
    const sandbox = tx.objectStore('sandbox')
    const request = sandbox.get('data')
    let output: T
    tx.oncomplete = () => resolve(output)
    tx.onabort = () => reject(new Error('Storan demo tidak tersedia.'))
    request.onsuccess = async () => {
      try {
        const data: Memory = request.result ?? seed()
        const db = new Store(undefined, data)
        const result = await handle(
          db,
          { uid, email: uid ? uid + '@example.com' : '' },
          action,
          body as Record<string, unknown>,
        )
        if (db.flush() || !request.result) sandbox.put(data, 'data')
        output = (result ?? true) as T
      } catch (error) {
        reject(
          error instanceof ZodError
            ? new Problem('Sila semak input, waktu operasi dan format fail.')
            : error,
        )
        tx.abort()
      }
    }
  })
}

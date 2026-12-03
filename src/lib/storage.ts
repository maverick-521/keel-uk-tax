import { normaliseBooks } from './books.ts'

const LS_KEY = 'keel.books.v1'
const DB_NAME = 'keel'
const STORE = 'kv'

export function loadLocal(): ReturnType<typeof normaliseBooks> {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return null
    return normaliseBooks(JSON.parse(raw))
  } catch {
    return null
  }
}

export function saveLocal(books: unknown): void {
  localStorage.setItem(LS_KEY, JSON.stringify(books))
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('IndexedDB failed to open'))
  })
}

export async function loadIdb(): Promise<ReturnType<typeof normaliseBooks>> {
  try {
    const db = await openDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const request = tx.objectStore(STORE).get('books')
      request.onsuccess = () => resolve(normaliseBooks(request.result))
      request.onerror = () => reject(request.error ?? new Error('IndexedDB read failed'))
    })
  } catch {
    return null
  }
}

export async function saveIdb(books: unknown): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(books, 'books')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'))
  })
}

export function pickNewer<T extends { updatedAt: string }>(local: T | null, remote: T | null): T | null {
  if (!local) return remote
  if (!remote) return local
  return local.updatedAt >= remote.updatedAt ? local : remote
}

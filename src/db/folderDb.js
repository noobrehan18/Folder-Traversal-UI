const DB_NAME = 'folder-explorer-db'
const DB_VERSION = 1
const STORE_NAME = 'explorerState'
const STATE_KEY = 'main'

const openDb = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const withStore = async (mode, handler) => {
  const db = await openDb()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode)
    const store = transaction.objectStore(STORE_NAME)

    handler(store, resolve, reject)

    transaction.oncomplete = () => db.close()
    transaction.onerror = () => reject(transaction.error)
  })
}

export const loadExplorerState = async () => {
  try {
    return await withStore('readonly', (store, resolve, reject) => {
      const request = store.get(STATE_KEY)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
  } catch {
    return null
  }
}

export const saveExplorerState = async (payload) => {
  try {
    await withStore('readwrite', (store, resolve, reject) => {
      const request = store.put({ id: STATE_KEY, ...payload })
      request.onsuccess = () => resolve(true)
      request.onerror = () => reject(request.error)
    })
  } catch {
    // Skip hard failure to keep UI responsive if browser storage is unavailable.
  }
}

import type { PersistStorable, PersistStorableValues } from './storable'
import {
  persistIsNewerDocument,
  persistReadDocument,
  persistWarnNewerDocument,
  persistWriteDocument,
  type PersistKeyStore,
  type PersistLayer,
} from './document'

/**
 * Names a storage key in the convention every package follows, `practic_<package>_<subkey>`, so stored data is
 * recognisable by the package that owns it and never collides with another package's.
 *
 * @param packageName - Package name without the `@practic/` scope, such as `force-directed`.
 * @param subkey - What the key holds within the package, such as `generations`.
 */
export const persistStorageKey = (packageName: string, subkey: string) => `practic_${packageName}_${subkey}`

/**
 * Storage key used when a location does not name one, by every layer and hook, so they all find the same data. It
 * keeps the name it had when the contract lived in `@practic/bui`, so values stored then still load.
 */
export const persistDefaultKey = persistStorageKey('bui', 'default')

const noValues: PersistStorableValues = {}

/**
 * Creates the fallback persistence layer: values are written straight to Web Storage, one document per
 * storage key holding every attribute, written by {@link persistWriteDocument} in the format every layer shares. Everything reading the same key stays in sync, changes from other tabs are picked up,
 * and values stay in memory when storage is unavailable (private windows, blocked site data).
 *
 * @param getStorage - Returns the storage to use, such as `() => sessionStorage`; defaults to `localStorage`.
 */
export function persistCreateStorageLayer(getStorage: () => Storage = () => localStorage): PersistLayer {
  // parsed once per key, so a snapshot keeps its identity until the key changes
  const cache = new Map<string, PersistStorableValues>()
  const listeners = new Map<string, Set<() => void>>()
  const subscribers = new Map<string, (listener: () => void) => () => void>()

  /**
   * Reads every value stored under a key from storage, treating unreadable or blocked storage as empty.
   *
   * @param key - Storage key.
   */
  const load = (key: string) => {
    const text = loadText(key)
    return text === undefined ? undefined : persistReadDocument(text)
  }

  /**
   * Reads the text stored under a key, or nothing when storage is unreadable or blocked.
   *
   * @param key - Storage key.
   */
  const loadText = (key: string) => {
    try {
      return getStorage().getItem(key)
    } catch {
      return undefined
    }
  }

  /**
   * Reads every value stored under a key, once per change.
   *
   * @param key - Storage key.
   */
  const read = (key: string) => {
    const cached = cache.get(key)
    if (cached) return cached

    const values = load(key) ?? noValues
    cache.set(key, values)
    return values
  }

  /**
   * Stores one value and notifies the components reading its key.
   *
   * @param key - Storage key.
   * @param attr - Attribute within the key.
   * @param value - Value to store.
   */
  const write = (key: string, attr: string, value: PersistStorable) => {
    const text = loadText(key)
    const newer = text !== undefined && persistIsNewerDocument(text)
    // merged with what storage holds now, so values another layer or tab wrote meanwhile are kept
    const next = { ...(text === undefined || newer ? read(key) : persistReadDocument(text)), [attr]: value }
    cache.set(key, next)
    if (newer) persistWarnNewerDocument(key)
    else {
      try {
        getStorage().setItem(key, persistWriteDocument(next))
      } catch {
        // without storage the value still applies, from memory, until the page reloads
      }
    }
    for (const listener of listeners.get(key) ?? []) listener()
  }

  /**
   * Returns the subscription for a key, created once so React keeps the same subscription between renders.
   *
   * @param key - Storage key.
   */
  const subscribeTo = (key: string) => {
    let subscribe = subscribers.get(key)
    if (!subscribe) {
      subscribe = (listener) => {
        const keyListeners = listeners.get(key) ?? new Set()
        listeners.set(key, keyListeners.add(listener))

        /**
         * Rereads the key when another tab changes it.
         *
         * @param event - Storage change from another tab.
         */
        const onStorage = (event: StorageEvent) => {
          if (event.key !== key) return
          cache.delete(key)
          listener()
        }
        window.addEventListener('storage', onStorage)

        return () => {
          keyListeners.delete(listener)
          window.removeEventListener('storage', onStorage)
        }
      }
      subscribers.set(key, subscribe)
    }
    return subscribe
  }

  const stores = new Map<string, PersistKeyStore>()
  return {
    getStore: (key) => {
      let store = stores.get(key)
      if (!store) {
        store = {
          getValues: () => read(key),
          setValue: (attr, value) => write(key, attr, value),
          subscribe: subscribeTo(key),
          // Web Storage is read synchronously
          ready: () => Promise.resolve(),
        }
        stores.set(key, store)
      }
      return store
    },
  }
}

import { del, get, set } from 'idb-keyval'
import {
  persistDocumentVersion,
  persistIsNewerDocument,
  persistReadDocument,
  persistWarnNewerDocument,
  persistWriteDocument,
  type PersistKeyStore,
  type PersistStorable,
  type PersistStorableValues,
} from '@/core'
import { devtools, persist, type PersistStorage, type StorageValue } from 'zustand/middleware'
import { createStore } from 'zustand/vanilla'

type PersistedState = { values: PersistStorableValues }

/**
 * Wraps stored text as zustand's storage value. The text is read with the contract in `@practic/persist/core`, so data any layer
 * wrote survives switching to this one, and values JSON cannot hold, such as dates, come back as they were written.
 *
 * @param text - Stored text, or `null` when nothing is stored.
 * @returns The storage value, or `null` when nothing is stored: zustand then keeps the current state, rather than
 *   merging an empty document over values set while an asynchronous storage (IndexedDB) was still loading.
 */
const toStorageValue = (text: string | null): StorageValue<PersistedState> | null =>
  text === null ? null : { state: { values: persistReadDocument(text) }, version: persistDocumentVersion }

// both write the contract's `PersistDocument`, so every persistence layer shares the same data
const localDocumentStorage: PersistStorage<PersistedState> = {
  getItem: (name) => {
    try {
      return toStorageValue(localStorage.getItem(name))
    } catch {
      // blocked storage reads as empty
      return null
    }
  },
  setItem: (name, value) => {
    try {
      // a newer release's document stays as it is; this page keeps its changes in memory
      if (persistIsNewerDocument(localStorage.getItem(name))) return persistWarnNewerDocument(name)
      localStorage.setItem(name, persistWriteDocument(value.state.values))
    } catch {
      // without storage the value still applies, from the store, until the page reloads
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      // nothing to remove when storage is blocked
    }
  },
}

const indexedDBDocumentStorage: PersistStorage<PersistedState> = {
  getItem: async (name) => toStorageValue((await get<string>(name)) ?? null),
  setItem: async (name, value) => {
    // a newer release's document stays as it is; this page keeps its changes in memory
    if (persistIsNewerDocument((await get<string>(name)) ?? null)) return persistWarnNewerDocument(name)
    await set(name, persistWriteDocument(value.state.values))
  },
  removeItem: async (name) => {
    await del(name)
  },
}

export type StoreBaseStorage = 'large-data'

interface StoreBaseState {
  values: PersistStorableValues
  setValue: (storeAttr: string, value: PersistStorable) => void
}

const localStoreBase = new Map<string, PersistKeyStore>()
const largeStoreBase = new Map<string, PersistKeyStore>()

/**
 * Narrows what zustand hands `merge` to the state this layer's storage reads. zustand types it `unknown` because its
 * storage is pluggable; this layer's `getItem` always returns {@link PersistedState}.
 *
 * @param state - State read from storage, or nothing when none is stored.
 */
const isPersistedState = (state: unknown): state is PersistedState =>
  typeof state === 'object' && state !== null && 'values' in state && typeof state.values === 'object' && state.values !== null

/**
 * Creates a persisted Zustand store for one storage key and backend, as the contract's `PersistKeyStore`.
 *
 * @param storeKey - Key used by the persistence middleware.
 * @param storage - Optional storage mode for values too large for local storage.
 * @returns The store of the key, for components and plain functions alike.
 */
const createStoreBase = (storeKey: string, storage?: StoreBaseStorage): PersistKeyStore => {
  const documentStorage = storage === 'large-data' ? indexedDBDocumentStorage : localDocumentStorage
  const loaded = Promise.withResolvers<void>()
  let isLoaded = false
  let setBeforeLoad = false

  const store = createStore<StoreBaseState>()(
    devtools(
      persist(
        (set) => ({
          values: {},
          setValue: (storeAttr, value) =>
            set((state) => ({
              values: { ...state.values, [storeAttr]: value },
            })),
        }),
        {
          name: storeKey,
          // stored exactly as the contract's `PersistDocument`, so any persistence layer reads what this one wrote
          version: persistDocumentVersion,
          partialize: (state) => ({ values: state.values }),
          storage: {
            ...documentStorage,
            // zustand writes on every change; one written before IndexedDB loads would hold only the values set so far
            // and replace the stored document, so it waits until the stored values have been merged in
            setItem: (name, value) => {
              if (isLoaded) return documentStorage.setItem(name, value)
              setBeforeLoad = true
            },
          },
          // values set while storage was loading are newer than the stored ones, so they win, and the rest are kept
          merge: (stored, current) => ({ ...current, values: { ...(isPersistedState(stored) ? stored.values : {}), ...current.values } }),
          // runs at once for localStorage, which is read synchronously, and when IndexedDB has loaded, or failed to
          onRehydrateStorage: () => (state) => {
            isLoaded = true
            if (setBeforeLoad && state) void documentStorage.setItem(storeKey, { state: { values: state.values }, version: persistDocumentVersion })
            loaded.resolve()
          },
        },
      ),
    ),
  )

  return {
    getValues: () => store.getState().values,
    setValue: (attr, value) => store.getState().setValue(attr, value),
    subscribe: (listener) => store.subscribe(() => listener()),
    ready: () => loaded.promise,
  }
}

/**
 * Reuses the single store assigned to a persistence key and backend.
 *
 * @param storeKey - Persistence key whose store should be returned.
 * @param storage - Optional storage mode for values too large for local storage.
 * @returns The existing store, or a newly registered store for the key.
 */
export const storeGetBase = (storeKey: string, storage?: StoreBaseStorage): PersistKeyStore => {
  const storeBase = storage === 'large-data' ? largeStoreBase : localStoreBase
  const existingStore = storeBase.get(storeKey)

  if (existingStore) {
    return existingStore
  }

  const store = createStoreBase(storeKey, storage)
  storeBase.set(storeKey, store)
  return store
}

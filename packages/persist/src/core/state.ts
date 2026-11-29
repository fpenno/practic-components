import { persistResolveStateAction, type PersistKeyStore, type PersistLocation, type PersistSetAction } from './document'
import type { PersistFormat } from './format'
import { persistIsStorable, persistRefusal, type PersistStorable, type PersistStorableCompatible, type PersistStorableValues } from './storable'
import { persistDefaultKey } from './storage-layer'

/** Attribute a value without a `data-attr` is kept under, in its own memory store. */
const memoryAttr = 'value'

/**
 * Creates a store that keeps values in memory only. A value without an attribute lives in one, so it works like any
 * other but is never read from or written to storage.
 */
export function persistCreateMemoryKeyStore(): PersistKeyStore {
  let values: PersistStorableValues = {}
  const listeners = new Set<() => void>()
  return {
    getValues: () => values,
    setValue: (attr, value) => {
      values = { ...values, [attr]: value }
      for (const listener of listeners) listener()
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    ready: () => Promise.resolve(),
  }
}

/**
 * Reads one value from a store, or the initial value until one is stored: what every persisted state handle and hook
 * reads, so they agree on it.
 *
 * @param store - Store of the value's key.
 * @param attr - Attribute of the value; without one, the attribute a memory store keeps it under.
 * @param initialValue - Value returned until one is stored, or when the format cannot read the stored one.
 * @param format - How the value is stored, when it has a format.
 */
export const persistReadValue = <T>(store: PersistKeyStore, attr: string | undefined, initialValue: T, format?: PersistFormat<T>) => {
  const stored = store.getValues()[attr ?? memoryAttr]
  if (stored === undefined) return initialValue
  // with a format, the value is read through it; without one, storage holds untyped values, and a value read back is
  // taken to be what was written under this attribute
  return format ? (format.decode(stored) ?? initialValue) : (stored as T)
}

/**
 * Stores one value, resolved like React's `useState` setter, after proving that a layer can store it.
 *
 * @param store - Store of the value's key.
 * @param attr - Attribute of the value; without one, the attribute a memory store keeps it under.
 * @param initialValue - Value an updater receives until one is stored.
 * @param action - Replacement value or updater function.
 * @param format - How the value is stored, when it has a format: stored with its version.
 */
export const persistWriteValue = <T>(
  store: PersistKeyStore,
  attr: string | undefined,
  initialValue: T,
  action: PersistSetAction<T>,
  format?: PersistFormat<T>,
) => {
  const attrName = attr ?? memoryAttr
  const next = persistResolveStateAction(action, persistReadValue(store, attr, initialValue, format))
  if (!persistIsStorable(next)) throw new Error(persistRefusal(attrName))
  store.setValue(attrName, format ? format.encode(next) : (next satisfies PersistStorable))
}

/**
 * One persisted value, declared once and shared by components and plain functions. Components read it with
 * `usePersistedState(state)`; code outside React calls `get`, `set` and `subscribe`, which always see the current value.
 */
export type PersistedState<T> = PersistLocation<T> & {
  /** The current value: the stored one, or `initialValue` until one is stored. */
  get: () => T
  /** Stores a value or the result of an updater, like React's `useState` setter. */
  set: (action: PersistSetAction<T>) => void
  /** Calls the listener after every change to the value's key; returns the function that stops it. */
  subscribe: (listener: () => void) => () => void
  /** Resolves once stored values have loaded: at once for `localStorage`, later for IndexedDB. */
  ready: () => Promise<void>
  /** The store holding the value: the layer's store for its key, or its own memory store without an attribute. */
  store: () => PersistKeyStore
}

/**
 * Declares a persisted value kept in stores of one's own choosing, as `@practic/persist` does to pick IndexedDB.
 * Stores are looked up on each call, so a handle declared at module scope uses whichever layer is registered by then.
 *
 * @param getStore - Returns the store of a storage key, the same one each time for the same key.
 * @param location - Where the value lives, and its initial value. Without `attr`, it stays in memory.
 */
export function persistCreateStateIn<T extends PersistStorableCompatible<T>>(
  getStore: (key: string) => PersistKeyStore,
  location: PersistLocation<T>,
): PersistedState<T> {
  const { key = persistDefaultKey, attr, initialValue, format } = location
  const memory = attr ? undefined : persistCreateMemoryKeyStore()
  const store = () => memory ?? getStore(key)
  return {
    key,
    attr,
    initialValue,
    format,
    store,
    get: () => persistReadValue(store(), attr, initialValue, format),
    set: (action) => persistWriteValue(store(), attr, initialValue, action, format),
    subscribe: (listener) => store().subscribe(listener),
    ready: () => store().ready(),
  }
}

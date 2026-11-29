import { useCallback, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react'
import {
  persistCreateMemoryKeyStore,
  persistDefaultKey,
  persistReadValue,
  persistWriteValue,
  type PersistedState,
  type PersistKeyStore,
  type PersistLocation,
  type PersistStorableCompatible,
} from '@/core'

/** A persisted value and a setter that behaves like React's `useState` setter. */
export type PersistState<T> = {
  value: T
  setValue: Dispatch<SetStateAction<T>>
}

/**
 * Reads and sets a persisted value from a component, with stores of one's own choosing: the hook behind every
 * `usePersistedState` and `Persist.Root`, this package's and `@practic/bui`'s.
 *
 * @param getStore - Returns the store of a storage key, the same one each time for the same key.
 * @param state - A value declared with `persistCreateStateIn`, or where the value lives and its initial value.
 *   Without `attr`, the value stays in this component's memory.
 */
export function usePersistedStateIn<T extends PersistStorableCompatible<T>>(
  getStore: (key: string) => PersistKeyStore,
  state: PersistedState<T> | PersistLocation<T>,
): PersistState<T> {
  const [memory] = useState(persistCreateMemoryKeyStore)
  const { key = persistDefaultKey, attr, initialValue, format } = state
  const store = 'store' in state ? state.store() : attr ? getStore(key) : memory

  const value = useSyncExternalStore(
    store.subscribe,
    () => persistReadValue(store, attr, initialValue, format),
    () => initialValue,
  )
  // React's action handed to the contract's own: a React release that changed its shape would fail here
  const setValue = useCallback(
    (action: SetStateAction<T>) => persistWriteValue(store, attr, initialValue, action, format),
    [store, attr, initialValue, format],
  )

  return { value, setValue }
}

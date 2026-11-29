import { usePersistedStateIn, type PersistState } from '@practic/persist'
import {
  persistCreateStateIn,
  persistGetLayer,
  type PersistedState,
  type PersistLocation,
  type PersistStorableCompatible,
} from '@practic/persist/core'

/**
 * Declares a persisted value stored through the registered persistence layer, to share between components
 * (`usePersistedState(state)`) and plain functions (`state.get()`, `state.set(…)`). Declare it at module scope.
 *
 * @param location - Where the value lives, and its initial value. Without `attr`, it stays in memory.
 */
export function persistCreateState<T extends PersistStorableCompatible<T>>(location: PersistLocation<T>): PersistedState<T> {
  return persistCreateStateIn((key) => persistGetLayer().getStore(key), location)
}

/**
 * Reads and sets a persisted value from a component, stored through the registered persistence layer: the hook form of
 * `Persist.Root`, for state used across a component rather than inside one render prop.
 *
 * @param state - A value declared with {@link persistCreateState}, or where the value lives and its initial value.
 *   Without `attr`, the value stays in this component's memory.
 */
export function usePersistedState<T extends PersistStorableCompatible<T>>(state: PersistedState<T> | PersistLocation<T>): PersistState<T> {
  return usePersistedStateIn((key) => persistGetLayer().getStore(key), state)
}

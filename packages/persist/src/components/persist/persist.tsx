import { storeGetBase, type StoreBaseStorage } from '@/lib/stores/base'
import {
  persistCreateStateIn,
  type PersistedState,
  type PersistKeys,
  type PersistLayer,
  type PersistLocation,
  type PersistStorableCompatible,
} from '@/core'
import { useEffect, type PropsWithChildren, type ReactNode } from 'react'
import { usePersistedStateIn, type PersistState } from './persisted-state'

export type PersistItem<T extends PersistStorableCompatible<T>> = PersistKeys &
  Pick<PersistLocation<T>, 'format'> & {
    /** Value used to initialize the persisted state. */
    initialValue: T
    /** Optional storage mode for values too large for local storage. */
    storage?: StoreBaseStorage
    /** Render function that receives the current value and its state setter. */
    children: (state: PersistState<T>) => ReactNode
  }

/** Where a value lives, its initial value, and optionally IndexedDB (`storage: 'large-data'`) instead of `localStorage`. */
export type PersistedStateOptions<T> = PersistLocation<T> & {
  /** Set to `large-data` to persist with IndexedDB instead of local storage. */
  storage?: StoreBaseStorage
}

/**
 * Declares a persisted value once, at module scope, to share between components (`usePersistedState(state)`) and
 * plain functions: `state.get()`, `state.set(…)`, `state.subscribe(…)` and `state.ready()`.
 *
 * @param options - Where the value lives, its initial value, and its storage. Without `attr`, it stays in memory.
 */
export function persistCreateState<T extends PersistStorableCompatible<T>>({ storage, ...location }: PersistedStateOptions<T>): PersistedState<T> {
  return persistCreateStateIn((key) => storeGetBase(key, storage), location)
}

/**
 * Reads and sets a persisted value from a component: the hook form of `Persist.Root`.
 *
 * @param state - A value declared with {@link persistCreateState}, or where the value lives, its initial value and
 *   its storage. Without `attr`, the value stays in this component's memory.
 */
export function usePersistedState<T extends PersistStorableCompatible<T>>(state: PersistedState<T> | PersistedStateOptions<T>): PersistState<T> {
  const storage = 'store' in state ? undefined : state.storage
  return usePersistedStateIn((key) => storeGetBase(key, storage), state)
}

/**
 * Owns local or persisted state and exposes it through a render prop.
 *
 * @param props - Configuration for the persisted state owner. `data-key`: Optional storage key; the default key
 * otherwise. `data-attr`: Attribute under which the value is stored; without it, the value stays in memory.
 * @returns The content produced by the render function.
 */
export const PersistRoot = <T extends PersistStorableCompatible<T>>({
  'data-key': key,
  'data-attr': attr,
  initialValue,
  format,
  storage,
  children,
}: PersistItem<T>) => children(usePersistedState({ key, attr, initialValue, format, storage }))

export { persistFormat } from '@/core'

export type {
  PersistCompatible,
  PersistedState,
  PersistFormat,
  PersistKeys,
  PersistLocation,
  PersistStorable,
  PersistStorableCompatible,
  PersistValue,
} from '@/core'

/**
 * Synchronizes one property with the persisted state while avoiding equivalent state updates.
 *
 * @param props - Configuration for the property synchronization effect. `children`: Optional content rendered without
 * modification.
 * @returns The supplied child content.
 */
export const PersistEffect = <T, K extends keyof T>({
  state: { setValue },
  valKey,
  val,
  children,
}: PropsWithChildren<{
  /** Persisted state whose value will be updated. */
  state: PersistState<T>
  /** Property in the persisted value to synchronize. */
  valKey: K
  /** New value for the selected property. */
  val: T[K]
}>) => {
  useEffect(() => {
    setValue((current) => (current[valKey] === val ? current : { ...current, [valKey]: val }))
  }, [setValue, valKey, val])

  return children
}

/**
 * A persistence layer over this package's store, so components storing through the registered layer, such as
 * `@practic/bui`'s, keep their state here once it is registered: `persistRegisterLayer(persistLayer)` before rendering.
 */
export const persistLayer: PersistLayer = {
  getStore: (key) => storeGetBase(key),
}

/**
 * Groups the persistence state owner and synchronization effect into a compound component API.
 */
export const Persist = Object.assign(
  {},
  {
    Root: PersistRoot,
    Effect: PersistEffect,
  },
)

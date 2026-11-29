import type { ReactNode } from 'react'
import type { PersistState } from '@practic/persist'
import type { PersistKeys, PersistLocation, PersistStorableCompatible } from '@practic/persist/core'
import { usePersistedState } from './persisted-state'

export type PersistRootProps<T extends PersistStorableCompatible<T>> = PersistKeys &
  Pick<PersistLocation<T>, 'format'> & {
    /** Value used to initialize the state. */
    initialValue: T
    /** Render function that receives the current value and its state setter. */
    children: (state: PersistState<T>) => ReactNode
  }

/**
 * Owns local or persisted state and exposes it through a render prop. With `data-attr`, the value is stored through
 * the registered persistence layer; without it, it stays in memory, so persisting is the caller's choice.
 *
 * @param props - Persistence keys, the initial value, and the render function. `data-key`: Optional storage key; the
 * default key otherwise. `data-attr`: Attribute under which the value is stored; without it, nothing is stored.
 */
function PersistRoot<T extends PersistStorableCompatible<T>>({
  'data-key': key,
  'data-attr': attr,
  initialValue,
  format,
  children,
}: PersistRootProps<T>) {
  return children(usePersistedState({ key, attr, initialValue, format }))
}

/**
 * Persisted state for `@practic/bui` components, stored through whichever persistence layer is registered.
 */
export const Persist = { Root: PersistRoot }

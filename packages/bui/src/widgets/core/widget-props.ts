import type { PersistKeys } from '@/components/persist'
import type { CtrlSelectOptionItem } from '../controls/select-option'

/**
 * Props of a widget that keeps its root's value through `Persist.Root`: the root's own props, without those the widget
 * owns (the value, and the children it renders), plus where the value persists and the value to start from.
 */
export type PersistedWidgetProps<RootProps, Value, Owned extends keyof RootProps> = PersistKeys &
  Omit<RootProps, Owned | 'children'> & {
    /** Value shown until one is stored. */
    initialValue?: Value
  }

/** A choice of a widget's list: its value, shown as it is, or the value with a label to show. */
export type WidgetItem<T extends string> = T | CtrlSelectOptionItem<T>

/**
 * Reads a choice as a value with its label, so lists accept plain strings and labelled values alike.
 *
 * @param item - The choice.
 */
export const optionFrom = <T extends string>(item: WidgetItem<T>): CtrlSelectOptionItem<T> =>
  typeof item === 'string' ? { value: item, label: item } : item

/**
 * Reads a stored value back as one of the choices, so a value stored for a choice that is gone reads as none.
 *
 * @param options - The choices, or any items with values.
 * @param value - The stored value.
 */
export const optionFind = <T extends string>(options: readonly Pick<CtrlSelectOptionItem<T>, 'value'>[], value: string | null) =>
  options.find((option) => option.value === value)?.value ?? null

/**
 * Reads stored values back as choices, keeping only those still offered, in the order they are offered.
 *
 * @param options - The choices, or any items with values.
 * @param values - The stored values.
 */
export const optionFilter = <T extends string>(options: readonly Pick<CtrlSelectOptionItem<T>, 'value'>[], values: readonly string[]) =>
  options.flatMap((option) => (values.includes(option.value) ? [option.value] : []))

import { Select } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { optionFind, optionFrom, type PersistedWidgetProps, type WidgetItem } from './widget-props'

export type SelectWidgetRootProps<T extends string> = PersistedWidgetProps<Select.Root.Props<T>, T | null, 'value' | 'defaultValue' | 'items'> & {
  /**
   * The options, values or values with labels: Base UI's root reads them to show the chosen value's label, and a stored
   * value none of them offers reads as none. The caller renders them as `Item`s.
   */
  items: readonly WidgetItem<T>[]
} & Pick<Select.Root.Props<T>, 'children'>

/**
 * A select whose chosen item can persist: Base UI's root, its value kept through `@practic/persist`. The root's own
 * props, such as `disabled`, `name` and `required`, pass through.
 *
 * @param props - Root props. `initialValue`: Value chosen until one is stored; none by default. `data-attr`: Attribute
 * the choice persists under; without it, the choice stays local. `onValueChange`: Called after each change is stored.
 * `children`: The parts: `Trigger` with its `Value`, and the `Portal` holding the `Item`s.
 */
function Root<T extends string>({
  items,
  initialValue = null,
  'data-key': key,
  'data-attr': attr,
  onValueChange,
  children,
  ...rootProps
}: SelectWidgetRootProps<T>) {
  const options = items.map(optionFrom)

  return (
    <Persist.Root<string | null>
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Select.Root<T>
          {...rootProps}
          items={options}
          value={optionFind(options, value)}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {children}
        </Select.Root>
      )}
    </Persist.Root>
  )
}

/**
 * A select as compound parts, the chosen item kept through `@practic/persist`: `Root` stores it and takes the
 * options; the other parts are the styled `Select` ones (`Trigger`, `Value`, `Icon`, `Portal`, `Positioner`, `Popup`, `List`, `Item`,
 * `ItemIndicator`, `ItemText`, …).
 *
 * @example
 * <SelectWidget.Root items={fruits} data-key='practic_app_fruit' data-attr='value'>
 *   <Select.Trigger aria-label='Fruit'>
 *     <Select.Value placeholder='Pick a fruit' />
 *     <Select.Icon>▾</Select.Icon>
 *   </Select.Trigger>
 *   <Select.Portal>
 *     <Select.Positioner>
 *       <Select.Popup>
 *         <Select.List>
 *           {fruits.map((fruit) => (
 *             <Select.Item key={fruit} value={fruit}>
 *               <Select.ItemText>{fruit}</Select.ItemText>
 *             </Select.Item>
 *           ))}
 *         </Select.List>
 *       </Select.Popup>
 *     </Select.Positioner>
 *   </Select.Portal>
 * </SelectWidget.Root>
 */
export const SelectWidget = { Root }

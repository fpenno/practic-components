import { Combobox } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { type PersistedWidgetProps } from './widget-props'

export type ComboboxWidgetRootProps = PersistedWidgetProps<Combobox.Root.Props<string>, string | null, 'value' | 'defaultValue' | 'items'> & {
  /** The items to filter and choose from, which `List` renders as the caller's function of each. */
  items: readonly string[]
} & Pick<Combobox.Root.Props<string>, 'children'>

/**
 * A filterable single-selection list whose selected item can persist: Base UI's root, its value kept through
 * `@practic/persist`. The root's own props, such as `disabled` and `name`, pass through.
 *
 * @param props - Root props. `initialValue`: Item chosen until one is stored; none by default. `data-attr`: Attribute
 * the choice persists under; without it, the choice stays local. `onValueChange`: Called after each change is stored.
 * `children`: The parts: `Input`, and the `Portal` holding `Empty` and the `List`.
 */
function Root({ items, initialValue = null, 'data-key': key, 'data-attr': attr, onValueChange, children, ...rootProps }: ComboboxWidgetRootProps) {
  return (
    <Persist.Root<string | null>
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Combobox.Root
          {...rootProps}
          items={items}
          value={value}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {children}
        </Combobox.Root>
      )}
    </Persist.Root>
  )
}

/**
 * A combobox as compound parts, the selected item kept through `@practic/persist`: `Root` stores it and takes the
 * items; the other parts are the styled `Combobox` ones (`Input`, `Portal`, `Positioner`, `Popup`, `Empty`, `List`, `Item`, `ItemIndicator`, …).
 *
 * @example
 * <ComboboxWidget.Root items={fruits} data-key='practic_app_fruit' data-attr='value'>
 *   <Combobox.Input aria-label='Fruit' />
 *   <Combobox.Portal>
 *     <Combobox.Positioner sideOffset={4}>
 *       <Combobox.Popup>
 *         <Combobox.Empty>No fruit matches.</Combobox.Empty>
 *         <Combobox.List>
 *           {(fruit: string) => <Combobox.Item key={fruit} value={fruit}>{fruit}</Combobox.Item>}
 *         </Combobox.List>
 *       </Combobox.Popup>
 *     </Combobox.Positioner>
 *   </Combobox.Portal>
 * </ComboboxWidget.Root>
 */
export const ComboboxWidget = { Root }

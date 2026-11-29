import { Autocomplete } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { type PersistedWidgetProps } from './widget-props'

export type AutocompleteWidgetRootProps = PersistedWidgetProps<Autocomplete.Root.Props<string>, string, 'value' | 'defaultValue' | 'items'> & {
  /** The suggestions, which `List` renders as the caller's function of each. */
  items: readonly string[]
} & Pick<Autocomplete.Root.Props<string>, 'children'>

/**
 * An input that suggests matching items as you type, whose text can persist: Base UI's root, its value kept through
 * `@practic/persist`. The root's own props, such as `disabled` and `mode`, pass through.
 *
 * @param props - Root props. `initialValue`: Text shown until some is stored; empty by default. `data-attr`: Attribute
 * the text persists under; without it, the text stays local. `onValueChange`: Called after each change is stored.
 * `children`: The parts: `Input`, and the `Portal` holding `Empty` and the `List`.
 */
function Root({ items, initialValue = '', 'data-key': key, 'data-attr': attr, onValueChange, children, ...rootProps }: AutocompleteWidgetRootProps) {
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Autocomplete.Root
          {...rootProps}
          items={items}
          value={value}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {children}
        </Autocomplete.Root>
      )}
    </Persist.Root>
  )
}

/**
 * An autocomplete as compound parts, the text kept through `@practic/persist`: `Root` stores it and takes the
 * suggestions; the other parts are the styled `Autocomplete` ones (`Input`, `Portal`, `Positioner`, `Popup`, `Empty`, `List`, `Item`, …).
 *
 * @example
 * <AutocompleteWidget.Root items={fruits} data-key='practic_app_search' data-attr='value'>
 *   <Autocomplete.Input aria-label='Fruit' />
 *   <Autocomplete.Portal>
 *     <Autocomplete.Positioner sideOffset={4}>
 *       <Autocomplete.Popup>
 *         <Autocomplete.Empty>No fruit matches.</Autocomplete.Empty>
 *         <Autocomplete.List>
 *           {(fruit: string) => <Autocomplete.Item key={fruit} value={fruit}>{fruit}</Autocomplete.Item>}
 *         </Autocomplete.List>
 *       </Autocomplete.Popup>
 *     </Autocomplete.Positioner>
 *   </Autocomplete.Portal>
 * </AutocompleteWidget.Root>
 */
export const AutocompleteWidget = { Root }

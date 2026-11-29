import { Toggle, ToggleGroup } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { type PersistedWidgetProps } from './widget-props'
import { useWidgetValueOffered, useWidgetValues, widgetValuesOffered } from './widget-values'

// string values, as the parts that offer them are typed, the way Base UI's CheckboxGroup types its own
export type ToggleGroupWidgetRootProps = PersistedWidgetProps<ToggleGroup.Props<string>, string[], 'value' | 'defaultValue'> &
  Pick<ToggleGroup.Props<string>, 'children'>

/**
 * A toggle group whose pressed values can persist, one at a time unless `multiple` is set: Base UI's group, its value
 * kept through `@practic/persist`. Values no toggle offers any more read as not pressed. The group's own props, such
 * as `aria-label`, `multiple` and `orientation`, pass through.
 *
 * @param props - Group props. `initialValue`: Values pressed until some are stored; none by default. `data-attr`:
 * Attribute the pressed values persist under; without it, they stay local. `onValueChange`: Called after each change is
 * stored. `children`: The `Toggle`s.
 */
function Root({ initialValue = [], 'data-key': key, 'data-attr': attr, onValueChange, children, ...groupProps }: ToggleGroupWidgetRootProps) {
  const { values, provide } = useWidgetValues({ root: 'ToggleGroupWidget.Root', part: 'ToggleGroupWidget.Toggle' })

  return (
    <Persist.Root<string[]>
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <ToggleGroup<string>
          {...groupProps}
          value={widgetValuesOffered(values, value)}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {provide(children)}
        </ToggleGroup>
      )}
    </Persist.Root>
  )
}

/**
 * One toggle: Base UI's, which also tells the group it is offered.
 *
 * @param props - The toggle's props, Base UI's own.
 */
function ToggleOffered(props: Toggle.Props) {
  useWidgetValueOffered(props.value)
  return <Toggle {...props} />
}

/**
 * A toggle group as compound parts, the pressed values kept through `@practic/persist`: `Root` (the group) stores
 * them, and `Toggle` offers a value.
 *
 * @example
 * <ToggleGroupWidget.Root aria-label='Align' data-key='practic_app_align' data-attr='value'>
 *   <ToggleGroupWidget.Toggle value='left'>Left</ToggleGroupWidget.Toggle>
 *   <ToggleGroupWidget.Toggle value='right'>Right</ToggleGroupWidget.Toggle>
 * </ToggleGroupWidget.Root>
 */
export const ToggleGroupWidget = { Root, Toggle: ToggleOffered }

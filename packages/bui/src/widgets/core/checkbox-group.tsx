import { Checkbox, CheckboxGroup } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { type PersistedWidgetProps } from './widget-props'
import { useWidgetValueOffered, useWidgetValues, widgetValuesOffered } from './widget-values'

export type CheckboxGroupWidgetRootProps<T extends string> = PersistedWidgetProps<CheckboxGroup.Props, T[], 'value' | 'defaultValue'> &
  Pick<CheckboxGroup.Props, 'children'>

/**
 * A group of checkboxes whose checked values can persist: Base UI's group, its value kept through
 * `@practic/persist`. Values no checkbox offers any more read as unchecked. The group's own props, such as
 * `aria-label`, `allValues` and `disabled`, pass through.
 *
 * @param props - Group props. `initialValue`: Values checked until some are stored; none by default. `data-attr`:
 * Attribute the checked values persist under; without it, they stay local. `onValueChange`: Called after each change is
 * stored. `children`: The checkboxes, each labelled, such as `<label><CheckboxGroupWidget.Checkbox value='a'>…`.
 */
function Root<T extends string>({
  initialValue = [],
  'data-key': key,
  'data-attr': attr,
  onValueChange,
  children,
  ...groupProps
}: CheckboxGroupWidgetRootProps<T>) {
  const { values, provide } = useWidgetValues({ root: 'CheckboxGroupWidget.Root', part: 'CheckboxGroupWidget.Checkbox' })

  return (
    <Persist.Root<string[]>
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <CheckboxGroup
          {...groupProps}
          value={widgetValuesOffered(values, value)}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {provide(children)}
        </CheckboxGroup>
      )}
    </Persist.Root>
  )
}

/**
 * One checkbox: Base UI's, which also tells the group it is offered.
 *
 * @param props - The checkbox's props, Base UI's own.
 */
function CheckboxOffered(props: Checkbox.Root.Props) {
  useWidgetValueOffered(props.value)
  return <Checkbox.Root {...props} />
}

/**
 * A group of checkboxes as compound parts, the checked values kept through `@practic/persist`: `Root` (the group)
 * stores them and `Checkbox` offers a value; its indicator is the styled `Checkbox.Indicator`. Each checkbox is
 * labelled by the caller.
 *
 * @example
 * <CheckboxGroupWidget.Root aria-label='Toppings' data-key='practic_app_toppings' data-attr='value'>
 *   <label>
 *     <CheckboxGroupWidget.Checkbox value='cheese'><Checkbox.Indicator /></CheckboxGroupWidget.Checkbox>
 *     Cheese
 *   </label>
 * </CheckboxGroupWidget.Root>
 */
export const CheckboxGroupWidget = { Root, Checkbox: CheckboxOffered }

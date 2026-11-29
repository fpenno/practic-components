import { Radio, RadioGroup } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import type { RadioGroup as RadioGroupComp } from '@base-ui/react/radio-group'
import { type PersistedWidgetProps } from './widget-props'
import { useWidgetValueOffered, useWidgetValues, widgetValueOffered } from './widget-values'

export type RadioGroupWidgetRootProps<T extends string> = PersistedWidgetProps<RadioGroupComp.Props<T | null>, T | null, 'value' | 'defaultValue'> &
  Pick<RadioGroup.Props, 'children'>

/**
 * A radio group whose selected value can persist: Base UI's group, its value kept through `@practic/persist`. A value
 * no radio offers any more reads as none. The group's own props, such as `aria-label`, `name` and `disabled`, pass
 * through.
 *
 * @param props - Group props. `initialValue`: Value selected until one is stored; none by default. `data-attr`:
 * Attribute the selection persists under; without it, the selection stays local. `onValueChange`: Called after each
 * change is stored. `children`: The radios, each labelled, such as `<label><RadioGroupWidget.Radio value='a'>…`.
 */
function Root<T extends string>({
  initialValue = null,
  'data-key': key,
  'data-attr': attr,
  onValueChange,
  children,
  ...groupProps
}: RadioGroupWidgetRootProps<T>) {
  const { values, provide } = useWidgetValues({ root: 'RadioGroupWidget.Root', part: 'RadioGroupWidget.Radio' })

  return (
    <Persist.Root<string | null>
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <RadioGroup
          {...groupProps}
          value={widgetValueOffered(values, value)}
          // typed here, since the styled group types its value loosely
          onValueChange={(next: T | null, details: RadioGroup.ChangeEventDetails) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {provide(children)}
        </RadioGroup>
      )}
    </Persist.Root>
  )
}

/**
 * One radio: Base UI's, which also tells the group it is offered.
 *
 * @param props - The radio's props, Base UI's own.
 */
function RadioOffered(props: Radio.Root.Props) {
  // Base UI types the value loosely; persisted widgets offer strings
  useWidgetValueOffered(typeof props.value === 'string' ? props.value : undefined)
  return <Radio.Root {...props} />
}

/**
 * A radio group as compound parts, the selection kept through `@practic/persist`: `Root` (the group) stores it and
 * `Radio` offers a value; its indicator is the styled `Radio.Indicator`. Each radio is labelled by the caller.
 *
 * @example
 * <RadioGroupWidget.Root aria-label='Plan' data-key='practic_app_plan' data-attr='value'>
 *   <label>
 *     <RadioGroupWidget.Radio value='free'><Radio.Indicator /></RadioGroupWidget.Radio>
 *     Free
 *   </label>
 * </RadioGroupWidget.Root>
 */
export const RadioGroupWidget = { Root, Radio: RadioOffered }

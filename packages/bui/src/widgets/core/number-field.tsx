import { NumberField } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { PersistedWidgetProps } from './widget-props'

export type NumberFieldWidgetRootProps = PersistedWidgetProps<NumberField.Root.Props, number | null, 'value' | 'defaultValue'> &
  Pick<NumberField.Root.Props, 'children'>

/**
 * A number field whose value can persist: Base UI's root, its value kept through `@practic/persist`. The root's own
 * props, such as `min`, `max`, `step`, `format` and `locale`, pass through.
 *
 * @param props - Root props. `initialValue`: Value shown until one is stored; empty by default. `data-attr`: Attribute
 * the value persists under; without it, the value stays local. `onValueChange`: Called after each change is stored.
 * `children`: The styled `NumberField` parts: `Group`, `Input`, `Decrement`, `Increment`, `ScrubArea`.
 */
function Root({ initialValue = null, 'data-key': key, 'data-attr': attr, onValueChange, children, ...rootProps }: NumberFieldWidgetRootProps) {
  return (
    <Persist.Root<number | null>
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <NumberField.Root
          {...rootProps}
          value={value}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {children}
        </NumberField.Root>
      )}
    </Persist.Root>
  )
}

/** Props for the elements the `NumberFieldWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type NumberFieldWidgetOverrides = WidgetOverrides<{
  Group: NumberField.Group.Props
  Decrement: NumberField.Decrement.Props
  Input: NumberField.Input.Props
  Increment: NumberField.Increment.Props
}>

export type NumberFieldWidgetProps = Omit<NumberFieldWidgetRootProps, 'children'> & {
  /** Accessible name of the input, such as `Quantity`, `Age` or `Points`. */
  label: NonNullable<NumberField.Input.Props['aria-label']>
  /**
   * What the step buttons show and are called: `−` and `+`, named `Decrease` and `Increase`, unless given. A text given
   * to show also names its button, unless a name is given too, so speech input can say what is seen.
   */
  labels?: {
    decrement?: NumberField.Decrement.Props['children']
    increment?: NumberField.Increment.Props['children']
    decrementName?: NumberField.Decrement.Props['aria-label']
    incrementName?: NumberField.Increment.Props['aria-label']
  }
  /** Props for the group, the step buttons and the input. */
  overrides?: NumberFieldWidgetOverrides
}

/**
 * The common number field: the input between its step buttons, whose value can persist. The root's own props pass
 * through; any other arrangement composes `NumberFieldWidget.Root`.
 *
 * @param props - Number field props.
 */
function NumberFieldWidgetPreset({ label, labels = {}, overrides = {}, ...rootProps }: NumberFieldWidgetProps) {
  const { decrement = '−', increment = '+' } = labels
  // the default glyphs are no words to say, so they get names; words shown are the names (WCAG 2.5.3, label in name)
  const decrementName = labels.decrementName ?? (typeof labels.decrement === 'string' ? labels.decrement : 'Decrease')
  const incrementName = labels.incrementName ?? (typeof labels.increment === 'string' ? labels.increment : 'Increase')
  const { propsGroup, propsDecrement, propsInput, propsIncrement } = overrides
  return (
    <Root {...rootProps}>
      <NumberField.Group {...widgetOverrideNoChildren<NumberField.Group.Props>({}, propsGroup)}>
        <NumberField.Decrement {...widgetOverrideNoChildren<NumberField.Decrement.Props>({ 'aria-label': decrementName }, propsDecrement)}>
          {decrement}
        </NumberField.Decrement>
        <NumberField.Input {...widgetOverride<NumberField.Input.Props>({ 'aria-label': label }, propsInput)} />
        <NumberField.Increment {...widgetOverrideNoChildren<NumberField.Increment.Props>({ 'aria-label': incrementName }, propsIncrement)}>
          {increment}
        </NumberField.Increment>
      </NumberField.Group>
    </Root>
  )
}

/**
 * A number field whose value can persist: the preset (`<NumberFieldWidget label='Age' />`), and `Root`, the stored
 * value, to compose with the styled `NumberField` parts.
 *
 * @example
 * <NumberFieldWidget.Root data-key='practic_app_seats' data-attr='value' min={1}>
 *   <NumberField.ScrubArea><label>Seats</label></NumberField.ScrubArea>
 *   <NumberField.Group>
 *     <NumberField.Input />
 *   </NumberField.Group>
 * </NumberFieldWidget.Root>
 */
export const NumberFieldWidget = Object.assign(NumberFieldWidgetPreset, { Root })

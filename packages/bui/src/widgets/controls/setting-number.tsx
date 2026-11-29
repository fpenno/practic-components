import { NumberField } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { ComponentProps } from 'react'
import { SETTING_CONTROL_WIDTH } from './control-width'

/** Props for the elements a `SettingNumber` draws, applied after its own (bui's `WidgetOverrides`). */
export type SettingNumberOverrides = WidgetOverrides<{
  Row: ComponentProps<'div'>
  Label: ComponentProps<'span'>
  Group: NumberField.Group.Props
  Decrement: NumberField.Decrement.Props
  Input: NumberField.Input.Props
  Increment: NumberField.Increment.Props
}>

/**
 * Edit a number beside its label with stepper buttons, reporting only complete values so partial input never reaches
 * the caller's state.
 *
 * @param props - Number setting properties.
 * @param props.label - Visible and accessible label.
 * @param props.value - Current value.
 * @param props.min - Smallest accepted value.
 * @param props.max - Largest accepted value.
 * @param props.step - Increment used by the stepper buttons.
 * @param props.onChange - Receives each committed value.
 * @param props.overrides - Props for the row, the label, the group, its step buttons and the input.
 */
export function SettingNumber({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  overrides = {},
}: {
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
  overrides?: SettingNumberOverrides
}) {
  const { propsRow, propsLabel, propsGroup, propsDecrement, propsInput, propsIncrement } = overrides
  return (
    <NumberField.Root
      value={value}
      min={min}
      max={max}
      step={step}
      onValueChange={(next) => {
        if (next !== null) onChange(next)
      }}
    >
      {/* A wrapping label would name the first button in the group, so the input is named directly */}
      <div
        {...widgetOverrideNoChildren<ComponentProps<'div'>>(
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' } },
          propsRow,
        )}
      >
        <span {...widgetOverrideNoChildren<ComponentProps<'span'>>({ 'aria-hidden': true }, propsLabel)}>{label}</span>
        <NumberField.Group {...widgetOverrideNoChildren<NumberField.Group.Props>({ style: { width: SETTING_CONTROL_WIDTH } }, propsGroup)}>
          <NumberField.Decrement {...widgetOverrideNoChildren<NumberField.Decrement.Props>({ 'aria-label': `Decrease ${label}` }, propsDecrement)}>
            −
          </NumberField.Decrement>
          <NumberField.Input {...widgetOverride<NumberField.Input.Props>({ 'aria-label': label, style: { flex: 1, minWidth: 0 } }, propsInput)} />
          <NumberField.Increment {...widgetOverrideNoChildren<NumberField.Increment.Props>({ 'aria-label': `Increase ${label}` }, propsIncrement)}>
            +
          </NumberField.Increment>
        </NumberField.Group>
      </div>
    </NumberField.Root>
  )
}

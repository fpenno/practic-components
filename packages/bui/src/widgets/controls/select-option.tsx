import { useSafeAreaBoundary } from '@/components/app/safe-area'
import { Select } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { ComponentProps } from 'react'
import { SETTING_CONTROL_WIDTH } from './control-width'

export type CtrlSelectOptionItem<T extends string> = { value: T; label: string }

/** Props for the elements a `CtrlSelectOption` draws, applied after its own (bui's `WidgetOverrides`). */
export type CtrlSelectOptionOverrides = WidgetOverrides<{
  Label: ComponentProps<'label'>
  Trigger: Select.Trigger.Props
  Value: Select.Value.Props
  Positioner: Select.Positioner.Props
  Popup: Select.Popup.Props
}>

/**
 * Choose one value from a fixed list of string options, keeping the option type through the change callback. Inside a
 * `SafeArea`, its list stays within the area.
 *
 * @param props - Select properties.
 * @param props.label - Visible and accessible label.
 * @param props.value - Currently chosen value.
 * @param props.options - Values to choose from, with their display labels.
 * @param props.onChange - Receives the newly chosen value.
 * @param props.overrides - Props for the label, the trigger, its value, the positioner and the popup.
 */
export function CtrlSelectOption<T extends string>({
  label,
  value,
  options,
  onChange,
  overrides = {},
}: {
  label: string
  value: T
  options: readonly CtrlSelectOptionItem<T>[]
  onChange: (value: T) => void
  overrides?: CtrlSelectOptionOverrides
}) {
  const boundary = useSafeAreaBoundary()
  const { propsLabel, propsTrigger, propsValue, propsPositioner, propsPopup } = overrides

  return (
    <label
      {...widgetOverrideNoChildren<ComponentProps<'label'>>(
        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' } },
        propsLabel,
      )}
    >
      {label}
      <Select.Root
        value={value}
        items={options}
        onValueChange={(next) => {
          if (next !== null) onChange(next)
        }}
      >
        <Select.Trigger {...widgetOverrideNoChildren<Select.Trigger.Props>({ style: { width: SETTING_CONTROL_WIDTH } }, propsTrigger)}>
          {/* A long value ends in an ellipsis rather than widening the control; the list shows it in full */}
          <Select.Value
            {...widgetOverride<Select.Value.Props>(
              { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'start' } },
              propsValue,
            )}
          />
          <Select.Icon>▾</Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner {...widgetOverrideNoChildren<Select.Positioner.Props>({ collisionBoundary: boundary ?? undefined }, propsPositioner)}>
            <Select.Popup {...widgetOverrideNoChildren<Select.Popup.Props>({}, propsPopup)}>
              <Select.List>
                {options.map((option) => (
                  <Select.Item
                    key={option.value}
                    value={option.value}
                  >
                    <Select.ItemIndicator>✓</Select.ItemIndicator>
                    <Select.ItemText>{option.label}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </label>
  )
}

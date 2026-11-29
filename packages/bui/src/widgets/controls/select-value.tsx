import { Select } from '@/components/base-ui/styled'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Values listed under a heading in a {@link CtrlSelectValue}. */
export type CtrlSelectValueGroup = { label: string; values: readonly string[] }

/** Props for the elements a `CtrlSelectValue` draws, applied after its own (bui's `WidgetOverrides`). */
export type CtrlSelectValueOverrides = WidgetOverrides<{
  Trigger: Select.Trigger.Props
  Positioner: Select.Positioner.Props
  Popup: Select.Popup.Props
}>

export type CtrlSelectValueProps = {
  /** Accessible name of the select. */
  'aria-label': string
  /** The chosen value, or `null` to show the placeholder. */
  value: string | null
  /** Values to choose from, each shown as written. */
  values?: readonly string[]
  /** Values listed under headings, after `values`. */
  groups?: readonly CtrlSelectValueGroup[]
  /** Shown while no value is chosen, such as `Choose a keyword…`. */
  placeholder?: string
  /** Receives the chosen value. */
  onValueChange: (value: string) => void
  /** Props for the trigger (such as its `style`, for its width), the positioner and the popup. */
  overrides?: CtrlSelectValueOverrides
}

/**
 * Choose one string from a list, shown as written: a keyword, a unit, a variable name. With `value={null}` and a
 * placeholder it acts as a menu of values to insert, such as `Use a variable…`, since choosing reports the value while
 * the select keeps showing its placeholder.
 *
 * @param props - Select properties.
 */
export function CtrlSelectValue({ value, values = [], groups = [], placeholder, onValueChange, overrides = {}, ...props }: CtrlSelectValueProps) {
  const { propsTrigger, propsPositioner, propsPopup } = overrides

  /**
   * Lists values as select items.
   *
   * @param items - Values to list.
   */
  const renderItems = (items: readonly string[]) =>
    items.map((item) => (
      <Select.Item
        key={item}
        value={item}
      >
        <Select.ItemIndicator>✓</Select.ItemIndicator>
        <Select.ItemText>{item}</Select.ItemText>
      </Select.Item>
    ))

  return (
    <Select.Root
      value={value}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next)
      }}
    >
      <Select.Trigger
        {...widgetOverrideNoChildren<Select.Trigger.Props>(
          {
            'aria-label': props['aria-label'],
            style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', minWidth: 0 },
          },
          propsTrigger,
        )}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <Select.Value placeholder={placeholder} />
        </span>
        <Select.Icon>▾</Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner {...widgetOverrideNoChildren<Select.Positioner.Props>({}, propsPositioner)}>
          <Select.Popup {...widgetOverrideNoChildren<Select.Popup.Props>({}, propsPopup)}>
            <Select.List>
              {renderItems(values)}
              {groups
                .filter((group) => group.values.length > 0)
                .map((group) => (
                  <Select.Group key={group.label}>
                    <Select.GroupLabel>{group.label}</Select.GroupLabel>
                    {renderItems(group.values)}
                  </Select.Group>
                ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}

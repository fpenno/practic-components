import { Toggle } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import type { PersistedWidgetProps } from './widget-props'

export type ToggleWidgetProps = PersistedWidgetProps<Toggle.Props, boolean, 'pressed' | 'defaultPressed'> & Required<Pick<Toggle.Props, 'children'>>

/**
 * Shows a toggle button whose pressed state can persist. The toggle's own props, such as `aria-label` and `disabled`,
 * pass through.
 *
 * @param props - Toggle props. `children`: What the button shows, such as `Bold` or an icon. `initialValue`: Whether it
 * starts pressed until a state is stored; unpressed by default. `data-attr`: Attribute the state persists under;
 * without it, the state stays local. `onPressedChange`: Called after each change is stored.
 */
export function ToggleWidget({ initialValue = false, 'data-key': key, 'data-attr': attr, onPressedChange, ...toggleProps }: ToggleWidgetProps) {
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Toggle
          {...toggleProps}
          pressed={value}
          onPressedChange={(next, details) => {
            setValue(next)
            onPressedChange?.(next, details)
          }}
        />
      )}
    </Persist.Root>
  )
}

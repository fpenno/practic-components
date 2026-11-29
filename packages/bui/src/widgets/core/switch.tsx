import { Switch } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import type { ComponentProps } from 'react'
import type { PersistedWidgetProps } from './widget-props'

export type SwitchWidgetProps = PersistedWidgetProps<Switch.Root.Props, boolean, 'checked' | 'defaultChecked'> &
  // the label beside the switch, such as `Notifications`
  Required<Pick<ComponentProps<'label'>, 'children'>>

/**
 * Shows a labelled switch whose state can persist. The root's own props, such as `disabled` and `name`, pass through.
 *
 * @param props - Switch props. `children`: Label beside the switch. `initialValue`: Whether it starts on until a state
 * is stored; off by default. `data-attr`: Attribute the state persists under; without it, the state stays local.
 * `onCheckedChange`: Called after each change is stored.
 */
export function SwitchWidget({
  children,
  initialValue = false,
  'data-key': key,
  'data-attr': attr,
  onCheckedChange,
  ...rootProps
}: SwitchWidgetProps) {
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <label>
          <Switch.Root
            {...rootProps}
            checked={value}
            onCheckedChange={(next, details) => {
              setValue(next)
              onCheckedChange?.(next, details)
            }}
          >
            <Switch.Thumb />
          </Switch.Root>
          {children}
        </label>
      )}
    </Persist.Root>
  )
}

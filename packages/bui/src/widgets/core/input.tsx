import { Input } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import type { PersistedWidgetProps } from './widget-props'

export type InputWidgetProps = PersistedWidgetProps<Input.Props, string, 'value' | 'defaultValue'>

/**
 * Shows a standalone input whose value can persist. The input's own props, such as `aria-label`, `placeholder` and
 * `type`, pass through.
 *
 * @param props - Input props. `initialValue`: Text shown until some is stored; empty by default. `data-attr`: Attribute
 * the text persists under; without it, the text stays local. `onValueChange`: Called after each change is stored.
 */
export function InputWidget({ initialValue = '', 'data-key': key, 'data-attr': attr, onValueChange, ...inputProps }: InputWidgetProps) {
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Input
          {...inputProps}
          value={value}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        />
      )}
    </Persist.Root>
  )
}

import { Input } from '@/components/base-ui/styled'
import { SETTING_CONTROL_WIDTH } from './control-width'

/**
 * Pick a `#rrggbb` color beside its label, lined up with a panel's selects and number settings.
 *
 * @param props - Color setting properties.
 * @param props.label - Visible and accessible label.
 * @param props.value - Chosen color, as `#rrggbb`.
 * @param props.onChange - Receives the newly chosen color.
 */
export function SettingColor({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
      {label}
      <Input
        type='color'
        value={value}
        onValueChange={onChange}
        style={{ width: SETTING_CONTROL_WIDTH, height: '2rem', padding: 0 }}
      />
    </label>
  )
}

import { Toggle } from '@/components/base-ui/styled/toggle'
import { useTheme } from './use-theme'

/**
 * Switches between light and dark mode. It is a `@practic/bui` Toggle, pressed in dark mode, so themes style it.
 *
 * @param props - Toggle props; the pressed state belongs to the colour mode.
 */
export function ThemeToggle(props: Omit<Toggle.Props, 'pressed' | 'onPressedChange'>) {
  const { theme, toggleTheme } = useTheme()

  return (
    <Toggle
      aria-label='Dark mode'
      {...props}
      pressed={theme === 'dark'}
      onPressedChange={toggleTheme}
    >
      {/* U+FE0E asks for the plain text glyph rather than a coloured emoji */}
      {theme === 'dark' ? '☾' : '☀\uFE0E'}
    </Toggle>
  )
}

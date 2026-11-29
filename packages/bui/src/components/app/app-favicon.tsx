import darkLogo from '@/assets/practic-logo-dark-96.png'
import lightLogo from '@/assets/practic-logo-light-96.png'
import { useTheme, type Theme } from './use-theme'

/** The crow logo for each colour mode, as the bundler gives its 96px images: what `AppHeader` and `AppFavicon` show. */
export const appLogo = { light: lightLogo, dark: darkLogo } satisfies Record<Theme, string>

/**
 * Sets the crow as the page's favicon, in the colour mode the page shows. `AppHeader` renders it unless told not to
 * (`favicon={false}`), as an app does when it declares its own icons, such as Next.js's `icon.tsx`. React places the
 * link in `<head>` wherever this renders.
 */
export function AppFavicon() {
  const { theme } = useTheme()
  return (
    <link
      rel='icon'
      href={appLogo[theme]}
    />
  )
}

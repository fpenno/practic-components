import type { CSSProperties } from 'react'

/**
 * The header's material as variables, published once so themes, inline styles and utility classes all read the same
 * values; system colours follow the `color-scheme` that `useTheme` applies. `AppChromeVariables` publishes it on the
 * page, and `IsolatedFrame` inside its frame.
 */
export const appChromeVariables = `:root {
  --app-chrome-surface: color-mix(in srgb, Canvas 70%, transparent);
  --app-chrome-border: color-mix(in srgb, CanvasText 15%, transparent);
  --app-chrome-blur: blur(12px);
}`

/**
 * Publishes the app chrome variables on the document root. React hoists the style into the head once, however many
 * components render it, so every component that relies on the variables renders this.
 */
export function AppChromeVariables() {
  return (
    <style
      href='bui-app-chrome'
      precedence='default'
    >
      {appChromeVariables}
    </style>
  )
}

/** The header's translucent, blurred fill, for chrome that draws its own edges. */
export const appChromeMaterial: CSSProperties = {
  background: 'var(--app-chrome-surface)',
  backdropFilter: 'var(--app-chrome-blur)',
  WebkitBackdropFilter: 'var(--app-chrome-blur)',
}

/** The header's hairline edge. */
export const appChromeBorder = '1px solid var(--app-chrome-border)'

/**
 * Style of anything floating over content (panels, toolbars, menus, floating buttons), so it looks exactly like the
 * header. Pair it with `AppChromeVariables` (which `AppHeader` and `SafeArea` already render).
 */
export const appChromeStyle: CSSProperties = { ...appChromeMaterial, border: appChromeBorder }

/**
 * Style of a floating button that holds only a centred icon, such as the settings cog or the help mark: the app chrome
 * in a square, since themes pad triggers for text.
 */
export const appChromeIconStyle: CSSProperties = {
  ...appChromeStyle,
  display: 'grid',
  placeItems: 'center',
  width: '2.25rem',
  height: '2.25rem',
  padding: 0,
}

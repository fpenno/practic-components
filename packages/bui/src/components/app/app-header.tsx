import { createContext, use, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { AppChromeVariables, appChromeBorder, appChromeMaterial } from './app-chrome'
import { AppFavicon, appLogo } from './app-favicon'
import { SafeAreaContext } from './safe-area-context'
import { ThemeToggle } from './theme-toggle'
import { useTheme } from './use-theme'

export type AppHeaderProps = Omit<ComponentProps<'header'>, 'title' | 'children'> & {
  /** Page title. */
  title: ReactNode
  /** Replaces the crow logo. */
  logo?: ReactNode
  /**
   * Sets the crow as the page's favicon (`AppFavicon`), on while the crow is the logo. Turn it off where the app
   * declares its own icons, such as Next.js's `icon.tsx`, so the page has one favicon.
   */
  favicon?: boolean
  /** Content after the title, such as navigation menus; it fills the space up to the actions. */
  navigation?: ReactNode
  /** Extra actions, placed before the theme toggle. */
  actions?: ReactNode
  /** The page, rendered below the header. */
  children?: ReactNode
}

// the header's height, published as `--app-header-height` so content can offset sticky elements and anchors below it
const headerHeight = '3.5rem'

// a two-row grid at least as tall as the page: the header stays stuck while any of the page scrolls behind it, and the
// content row has a definite height, so full-height content can use `height: 100%`; its one column is never wider than
// the window, since an `auto` column would grow to the title's unwrapped width and scroll the page sideways
const layoutStyle: CSSProperties & { '--app-header-height': string } = {
  '--app-header-height': headerHeight,
  display: 'grid',
  gridTemplateRows: 'auto minmax(0, 1fr)',
  gridTemplateColumns: 'minmax(0, 1fr)',
  minHeight: '100%',
}

// inline so the header looks the same in any app, whether or not its CSS tooling sees this package; system colours
// follow the `color-scheme` that `useTheme` applies
const headerStyle: CSSProperties = {
  position: 'sticky',
  top: 0,
  zIndex: 40,
  boxSizing: 'border-box',
  height: headerHeight,
  display: 'flex',
  alignItems: 'center',
  gap: '0.75rem',
  padding: '0 1rem',
  ...appChromeMaterial,
  borderBottom: appChromeBorder,
}

// whether a page is already inside an `AppHeader`, such as a package demo embedded in an app
const AppFrameContext = createContext(false)

// clears the host's chrome where the host sets it (its safe area), and nothing where the page is only a preview
const nestedPageStyle: CSSProperties = { minHeight: '100%', paddingTop: 'var(--app-safe-top, 0px)', boxSizing: 'border-box' }

// the title is what gives way on a narrow screen: one line, cut with an ellipsis, so the header never widens the page
const titleStyle: CSSProperties = {
  flex: '0 1 auto',
  margin: 0,
  minWidth: 0,
  overflow: 'hidden',
  whiteSpace: 'nowrap',
  textOverflow: 'ellipsis',
  fontSize: '1rem',
  fontWeight: 600,
}

// always rendered, so it keeps the actions and the toggle on the far right even without navigation; it keeps the width
// its content needs (`AppNavigation`'s menu button, a Back button), so the title shrinks instead of the navigation
// spilling over the actions
const navigationStyle: CSSProperties = { flex: 1, display: 'flex', alignItems: 'center' }

// the viewport below the header, an invisible box that popups of the page use as their collision boundary, so a popup
// shifted to fit never slides under the header
const boundaryStyle: CSSProperties = { position: 'fixed', inset: `${headerHeight} 0 0 0`, visibility: 'hidden', pointerEvents: 'none' }

/**
 * The page frame every demo shares: a header with the crow logo (also the favicon, unless `favicon` is false), a title, and the theme
 * toggle on the far right, above the page itself. The header sticks to the top, translucent and blurred, so the page
 * scrolls behind it; content offsets its own sticky elements with `var(--app-header-height)`. Popups of the page that
 * read `useSafeAreaBoundary` stay below it.
 * Inside another `AppHeader`, as when an app embeds a package's demo, it renders only the page, so one header frames both.
 *
 * @param props - Header props. `style`: Merged over the header's own style.
 */
export function AppHeader({ title, logo, favicon = logo === undefined, navigation, actions, children, style, ...props }: AppHeaderProps) {
  const { theme } = useTheme()
  const nested = use(AppFrameContext)
  const [boundary, setBoundary] = useState<HTMLDivElement | null>(null)

  // a page embedded in an app that already has a header shows only its content, below the host's chrome
  if (nested) return <div style={nestedPageStyle}>{children}</div>

  return (
    <div style={layoutStyle}>
      <AppChromeVariables />
      <header
        {...props}
        style={{ ...headerStyle, ...style }}
      >
        {favicon && <AppFavicon />}
        {logo ?? (
          <img
            src={appLogo[theme]}
            alt=''
            width={32}
            height={32}
          />
        )}
        <h1 style={titleStyle}>{title}</h1>
        <div style={navigationStyle}>{navigation}</div>
        {actions}
        <ThemeToggle />
      </header>
      <div style={{ minWidth: 0 }}>
        <div
          ref={setBoundary}
          aria-hidden
          style={boundaryStyle}
        />
        <AppFrameContext value={true}>
          <SafeAreaContext value={{ boundary, portal: null }}>{children}</SafeAreaContext>
        </AppFrameContext>
      </div>
    </div>
  )
}

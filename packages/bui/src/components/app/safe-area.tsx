import { use, useState, type ComponentProps, type CSSProperties } from 'react'
import { AppChromeVariables } from './app-chrome'
import { SafeAreaContext } from './safe-area-context'

export type SafeAreaPlacement = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

export type SafeAreaProps = Omit<ComponentProps<'div'>, 'ref'> & {
  /** Corner the content is aligned to. */
  placement?: SafeAreaPlacement
  /** Space between the safe area's edges and the content. */
  gap?: string
}

// the insets of app chrome (header, sidebars, drawers) laid over a container; a container whose content runs behind
// chrome sets the matching variables, such as `--app-safe-top: var(--app-header-height)`, and everywhere else they are 0
const safeInset = 'var(--app-safe-top, 0px) var(--app-safe-right, 0px) var(--app-safe-bottom, 0px) var(--app-safe-left, 0px)'

const placementStyles: Record<SafeAreaPlacement, CSSProperties> = {
  'top-left': { alignItems: 'flex-start', justifyContent: 'flex-start' },
  'top-right': { alignItems: 'flex-start', justifyContent: 'flex-end' },
  'bottom-left': { alignItems: 'flex-end', justifyContent: 'flex-start' },
  'bottom-right': { alignItems: 'flex-end', justifyContent: 'flex-end' },
}

// a zero-size layer at the area's origin: it takes pointer events the area passes through, so popups portaled into
// it (and popups nested in those, which Base UI portals into their parent's container) stay clickable, and it comes
// after the area's content, so they paint above it
const portalStyle: CSSProperties = { position: 'absolute', top: 0, left: 0, width: 0, height: 0, pointerEvents: 'auto' }

/**
 * Places floating UI (toolbars, panels, menu triggers) in a corner of its positioned parent, kept clear of the app
 * chrome laid over that parent, so full-bleed content can run behind a translucent header while its controls never
 * sit under it. The area passes clicks through to the content below except on its own children. Popups opened from
 * inside it use the area as their collision boundary ({@link useSafeAreaBoundary}), and panels that belong to the
 * page portal into it ({@link useSafeAreaPortal}), so they hide and go inert with that page.
 *
 * @param props - Safe area props, spread onto the area element. `children`: Floating UI to place. `style`: Merged over
 * the area's own style.
 */
export function SafeArea({ placement = 'top-left', gap = '0.75rem', children, style, ...props }: SafeAreaProps) {
  const [boundary, setBoundary] = useState<HTMLDivElement | null>(null)
  const [portal, setPortal] = useState<HTMLDivElement | null>(null)

  return (
    <div
      {...props}
      ref={setBoundary}
      data-safe-area={placement}
      style={{
        position: 'absolute',
        inset: safeInset,
        zIndex: 10,
        display: 'flex',
        padding: gap,
        pointerEvents: 'none',
        ...placementStyles[placement],
        ...style,
      }}
    >
      {/* bounded by the area in both directions, so content that can shrink (a field, a panel) does on a narrow screen
          instead of running past the area */}
      <div style={{ pointerEvents: 'auto', maxHeight: '100%', minWidth: 0, display: 'flex' }}>
        {/* floating UI placed here usually wears the app chrome, so its variables are always available */}
        <AppChromeVariables />
        <SafeAreaContext value={{ boundary, portal }}>{children}</SafeAreaContext>
      </div>
      <div
        ref={setPortal}
        style={portalStyle}
      />
    </div>
  )
}

/**
 * Read the element of the nearest enclosing {@link SafeArea}, or the viewport below an `AppHeader`, for popups to use as
 * their collision boundary so they open clear of the app chrome too.
 *
 * @returns The boundary element, or `null` outside a safe area and a header, or before it mounts.
 */
export function useSafeAreaBoundary() {
  return use(SafeAreaContext).boundary
}

/**
 * Read the portal layer of the nearest enclosing {@link SafeArea}, as the `container` of popups that belong to the page,
 * such as a pinned settings panel, so they hide and go inert with it while staying clickable.
 *
 * @returns The portal layer, or `null` outside a safe area or before it mounts.
 */
export function useSafeAreaPortal() {
  return use(SafeAreaContext).portal
}

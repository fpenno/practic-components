import { Menu } from '@/components/base-ui/styled/menu'
import { NavigationMenu } from '@/components/base-ui/styled/navigation-menu'
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { hashRouteHref, useHashRouteHref } from './use-hash-route'

export type AppNavigationItem = { id: string; label: string }

export type AppNavigationProps = {
  /** Pages to navigate between. */
  items: readonly AppNavigationItem[]
  /** Id of the page being shown. */
  activeId?: string
  /** Shows a page; pair it with `useHashRoute` to keep the page in the URL. */
  onNavigate: (id: string) => void
  /** Accessible name of the navigation, and the menu button's label when no page is active. */
  label?: string
}

const slotStyle: CSSProperties = { position: 'relative', display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }
// while the links show, their width never holds the header open, or they would always fit; once the menu shows, its
// button's width does, so the title gives way to it
const slotFittingStyle: CSSProperties = { ...slotStyle, contain: 'inline-size' }
// the menu button stays one line however narrow the header gets
const triggerStyle: CSSProperties = { whiteSpace: 'nowrap' }
// laid out at their natural width, so overflowing the slot is measurable even while they are hidden
const linksStyle: CSSProperties = { width: 'max-content', flexShrink: 0 }
// while the links fit, they sit in the slot as if unwrapped
const fittingStyle: CSSProperties = { display: 'contents' }
// once they do not, they are measured out of sight in a box the slot's size, which clips them, so their natural width
// never widens the page into a horizontal scroll
const measuringStyle: CSSProperties = { position: 'absolute', inset: 0, overflow: 'hidden', visibility: 'hidden', pointerEvents: 'none' }

/** The root's href never changes while the page is shown, so there is nothing to subscribe to. */
/**
 * Navigation for `AppHeader`'s `navigation` slot: a row of links while they fit beside the title, and a menu listing
 * the same pages once they do not, so any number of pages works at any width.
 *
 * @param props - Navigation properties.
 */
export function AppNavigation({ items, activeId, onNavigate, label = 'Pages' }: AppNavigationProps) {
  const slotRef = useRef<HTMLDivElement>(null)
  const linksRef = useRef<HTMLDivElement>(null)
  const [fits, setFits] = useState(true)
  const active = items.find((item) => item.id === activeId)
  const rootHref = useHashRouteHref('')

  useLayoutEffect(() => {
    const slot = slotRef.current
    const links = linksRef.current
    if (!slot || !links) return

    const observer = new ResizeObserver(() => setFits(links.scrollWidth <= slot.clientWidth))
    observer.observe(slot)
    observer.observe(links)
    return () => observer.disconnect()
  }, [])

  /**
   * Navigate in the app instead of letting the link reload the page, keeping its href for opening in a new tab.
   *
   * @param event - Click on a page link.
   * @param id - Id of the page the link shows.
   */
  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    onNavigate(id)
  }

  return (
    <div
      ref={slotRef}
      style={fits ? slotFittingStyle : slotStyle}
    >
      <div style={fits ? fittingStyle : measuringStyle}>
        <div
          ref={linksRef}
          style={linksStyle}
          aria-hidden={!fits}
          inert={!fits}
        >
          <NavigationMenu.Root aria-label={label}>
            <NavigationMenu.List>
              {items.map((item) => (
                <NavigationMenu.Item key={item.id}>
                  <NavigationMenu.Link
                    href={item.id ? hashRouteHref(item.id) : rootHref}
                    active={item.id === activeId}
                    aria-current={item.id === activeId ? 'page' : undefined}
                    onClick={(event) => handleLinkClick(event, item.id)}
                  >
                    {item.label}
                  </NavigationMenu.Link>
                </NavigationMenu.Item>
              ))}
            </NavigationMenu.List>
          </NavigationMenu.Root>
        </div>
      </div>

      {!fits && (
        <Menu.Root>
          <Menu.Trigger
            aria-label={label}
            style={triggerStyle}
          >
            {active?.label ?? label} ▾
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner sideOffset={4}>
              <Menu.Popup>
                <Menu.RadioGroup
                  value={activeId ?? ''}
                  onValueChange={(id: string) => onNavigate(id)}
                >
                  {items.map((item) => (
                    <Menu.RadioItem
                      key={item.id}
                      value={item.id}
                    >
                      <Menu.RadioItemIndicator>✓</Menu.RadioItemIndicator>
                      {item.label}
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </div>
  )
}

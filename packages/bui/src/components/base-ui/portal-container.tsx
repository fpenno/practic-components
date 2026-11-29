import type { Popover } from '@base-ui/react/popover'
import { createContext, use } from 'react'

/** Where a Base UI portal mounts its popup; every Base UI portal accepts the same `container` type. */
export type PortalContainer = Popover.Portal.Props['container']

const PortalContainerContext = createContext<PortalContainer>(undefined)

/**
 * Sets where the styled portals inside it mount their popups, for content rendered into another document (such as an
 * iframe), whose popups would otherwise land in the page's `document.body`, outside that document's styles.
 */
export const PortalContainerProvider = PortalContainerContext

/**
 * Resolves a styled portal's container: an explicit `container` wins, including `null` (which Base UI reads as "wait"),
 * and otherwise the nearest {@link PortalContainerProvider} applies, leaving Base UI's default when there is none.
 *
 * @param container - The portal's own `container` prop.
 */
export function usePortalContainer(container: PortalContainer) {
  const provided = use(PortalContainerContext)
  return container === undefined ? provided : container
}

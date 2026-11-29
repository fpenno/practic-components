import { buiCopyRegister } from '@/lib/copies'
import { useSyncExternalStore } from 'react'

// routes live in the hash as `#/route`, so a page's own in-page anchors (`#section`) still scroll without leaving it
const ROUTE_PREFIX = '#/'

/** What this module keeps in the history entry of an in-page anchor: the route the anchor was followed from. */
type HashRouteEntry = { hashRoute?: string }

const listeners = new Set<() => void>()
// the route being shown; read lazily, so importing this module never touches `window`
let currentRoute: string | undefined

/**
 * Read the route a hash points to.
 *
 * @param hash - URL hash, including its `#`.
 * @returns The route (empty at the root), or `undefined` for an in-page anchor, which keeps the current route.
 */
function readRoute(hash: string) {
  if (hash === '' || hash === '#') return ''
  if (hash.startsWith(ROUTE_PREFIX)) return hash.slice(ROUTE_PREFIX.length)
}

/**
 * Read the route being shown.
 */
function getRoute() {
  // a reload on an in-page anchor's URL keeps the route the anchor was followed from, which its history entry holds
  currentRoute ??= readRoute(window.location.hash) ?? readEntryRoute() ?? ''
  return currentRoute
}

/**
 * Read the route stored in the current history entry by {@link handleHashChange}.
 */
function readEntryRoute() {
  // `history.state` is typed `any`; other code may store other values, so the route is checked before it is used
  const route = (window.history.state as HashRouteEntry | null)?.hashRoute
  return typeof route === 'string' ? route : undefined
}

/**
 * Follow route changes the user makes (back, forward, a typed URL). An in-page anchor keeps the route it was followed
 * from, recorded in its history entry, so going back or forward to that entry shows the same page again.
 */
function handleHashChange() {
  const next = readRoute(window.location.hash) ?? readEntryRoute()
  if (next === undefined) {
    // added to what the entry holds, never in place of it: a framework's router (Next's) keeps its own state there, and
    // treats an entry without it as foreign, reloading the page when Back returns to it
    // `history.state` is typed `any`; only its own keys are spread back
    const kept = window.history.state as object | null
    window.history.replaceState({ ...kept, hashRoute: getRoute() } satisfies HashRouteEntry, '')
    return
  }
  if (next === getRoute()) return
  currentRoute = next
  listeners.forEach((listener) => listener())
}

/**
 * Subscribe to the hash route, sharing one `hashchange` listener between every subscriber.
 *
 * @param onChange - Called whenever the route changes.
 */
function subscribe(onChange: () => void) {
  // a second copy of the package keeps a route of its own, which this copy's links would not move
  buiCopyRegister()
  if (listeners.size === 0) window.addEventListener('hashchange', handleHashChange)
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
    if (listeners.size === 0) window.removeEventListener('hashchange', handleHashChange)
  }
}

/**
 * The href of a hash route, for links that should still open in a new tab. The root's is the page's own path, read
 * from the location, so call it for the root only in the browser, such as in an event handler; a link rendered on the
 * server takes `useHashRouteHref`.
 *
 * @param route - Route to link to, or an empty string for the root.
 */
export function hashRouteHref(route: string) {
  return route ? `${ROUTE_PREFIX}${route}` : `${window.location.pathname}${window.location.search}`
}

const subscribeToNothing = () => () => undefined

/**
 * The href of a hash route for a link a component renders, on the server too: the root's is read from the location,
 * which a server does not have, so the server and hydration render an empty href (the same page) and the browser fills
 * in the path right after. Other routes' hrefs are the same everywhere.
 *
 * @param route - Route to link to, or an empty string for the root.
 */
export function useHashRouteHref(route: string) {
  return useSyncExternalStore(
    subscribeToNothing,
    () => hashRouteHref(route),
    () => (route ? hashRouteHref(route) : ''),
  )
}

/**
 * Go to a hash route, animating the change with a view transition where the browser supports it. The route and the
 * React state that reads it update together inside the transition, so elements that share a `view-transition-name`
 * move between the two states.
 *
 * @param route - Route to show, or an empty string for the root.
 */
export function hashRouteNavigate(route: string) {
  if (route === getRoute()) return

  const update = async () => {
    currentRoute = route
    window.history.pushState(null, '', hashRouteHref(route))
    listeners.forEach((listener) => listener())
    // React renders external store updates synchronously in a microtask, so by the next task the new route is on screen
    await new Promise((resolve) => setTimeout(resolve))
  }

  if (document.startViewTransition) {
    // the browser skips the animation when the update outlasts its timeout (a slow machine) or another transition
    // starts, and rejects `ready`; the route has changed in `update` all the same, so only the animation is lost
    document.startViewTransition(update).ready.catch(() => undefined)
  } else void update()
}

/**
 * Keep a page section in the URL hash as `#/route`, so it can be linked to and the back button returns to the previous
 * one, while plain `#anchor` links inside the page keep working.
 *
 * @returns The current route (empty at the root) and the function that navigates to another.
 */
export function useHashRoute() {
  // a server has no hash, so it renders the root, and the browser moves to the hash's route once hydrated
  const route = useSyncExternalStore(subscribe, getRoute, () => '')
  return [route, hashRouteNavigate] as const
}

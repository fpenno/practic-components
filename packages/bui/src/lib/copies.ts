/**
 * Where the copies of this package in use are counted: on `globalThis`, under a key every copy finds, so two versions
 * installed, or one bundled twice, see each other.
 */
const copiesKey = Symbol.for('@practic/bui copies')

/** Identifies this copy of the package among those counted. */
const thisCopy = {}

/**
 * Records that this copy of `@practic/bui` is in use, and warns once when a second copy joins. Each copy keeps its own
 * hash route and React contexts, so parts from one copy do not see a provider or a route change from the other: the
 * app should install a single version. The stores shared across parts call it when they are first subscribed to.
 */
export function buiCopyRegister() {
  const holder: typeof globalThis & { [copiesKey]?: object[] } = globalThis
  const copies = (holder[copiesKey] ??= [])
  if (copies.includes(thisCopy)) return
  copies.push(thisCopy)
  if (copies.length === 2)
    console.warn(
      '@practic/bui is loaded more than once. Each copy keeps its own hash route and React contexts, so components from different copies do not see each other: the app should install a single version of @practic/bui.',
    )
}

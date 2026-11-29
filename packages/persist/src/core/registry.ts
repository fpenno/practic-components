import type { PersistLayer } from './document'
import { persistCreateStorageLayer } from './storage-layer'

/** The layer choice every copy of this module shares. */
type PersistRegistry = {
  /** The registered layer, or the fallback once one was needed. */
  layer: PersistLayer | undefined
  /** Whether a layer was handed out, which fixes the choice. */
  inUse: boolean
  /** One token per copy of this module that has used the registry. */
  copies: object[]
}

/**
 * Where the registry lives: on `globalThis`, under a key every copy of this module finds, so an app that ends up with
 * two copies (two versions installed, or one bundled twice) still registers and reads one layer.
 */
const registryKey = Symbol.for('@practic/persist/core registry')

/** Identifies this copy of the module among those sharing the registry. */
const thisCopy = {}

/**
 * Returns the shared registry, creating it on first use, and warns once when a second copy of this module joins it:
 * the layer is still shared, but the app carries the code twice and should install a single version.
 */
function persistRegistry(): PersistRegistry {
  const holder: typeof globalThis & { [registryKey]?: PersistRegistry } = globalThis
  const registry = (holder[registryKey] ??= { layer: undefined, inUse: false, copies: [] })
  if (!registry.copies.includes(thisCopy)) {
    registry.copies.push(thisCopy)
    if (registry.copies.length === 2)
      console.warn(
        '@practic/persist/core is loaded more than once. The copies share one persistence layer, but the app should install a single version of @practic/persist.',
      )
  }
  return registry
}

/**
 * Chooses the persistence layer components store their state through, such as `@practic/persist`'s `persistLayer`
 * for `@practic/bui`'s components. Call it before anything renders or reads a persisted value: components and
 * functions already reading one layer's stores would not follow a move to another. Without a registration, values go
 * straight to `localStorage`.
 *
 * @param layer - Layer to use from now on.
 */
export function persistRegisterLayer(layer: PersistLayer) {
  const registry = persistRegistry()
  // registering the same layer again, as hot reloading does, changes nothing
  if (layer === registry.layer) return
  if (registry.inUse) throw new Error('persistRegisterLayer must run before components render or a persisted value is read.')
  registry.layer = layer
}

/**
 * Returns the registered persistence layer, or the `localStorage` fallback, and fixes the choice for the session.
 */
export function persistGetLayer() {
  const registry = persistRegistry()
  registry.inUse = true
  registry.layer ??= persistCreateStorageLayer()
  return registry.layer
}

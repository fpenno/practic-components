/**
 * The `overrides` of a shared config, as a widget's `overrides` tune its parts: either values merged over the shared
 * config the way its tool merges configs, or a function given the shared config that returns the one to use, for
 * changes a merge cannot make, such as removing a plugin.
 */
export type ConfigOverrides<T> = T | ((shared: T) => T)

/**
 * Whether the overrides are the function form.
 *
 * @param overrides - A shared config's overrides.
 */
const isConfigOverrideFunction = <T>(overrides: ConfigOverrides<T>): overrides is (shared: T) => T => typeof overrides === 'function'

/**
 * A shared config with a package's overrides applied: merged with the tool's own merge, or replaced by the function's
 * result.
 *
 * @param shared - The config every package shares.
 * @param overrides - The package's overrides, if any.
 * @param merge - How the tool combines two configs, such as Vite's `mergeConfig`.
 * @returns The config to use.
 */
export function configOverride<T>(shared: T, overrides: ConfigOverrides<T> | undefined, merge: (shared: T, overrides: T) => T): T {
  if (overrides === undefined) return shared
  return isConfigOverrideFunction(overrides) ? overrides(shared) : merge(shared, overrides)
}

import path from 'node:path'
import { build, mergeConfig, type InlineConfig } from 'vite'
import { configOverride, type ConfigOverrides } from './overrides.ts'

export type BuildLibraryProps = {
  /** Absolute folder of the package, its `import.meta.dirname`. */
  packageRoot: string
  /** Merged over the build's inline Vite config with `mergeConfig`, or a function given it that returns the one to use. */
  overrides?: ConfigOverrides<InlineConfig>
}

/**
 * Builds a package's library into its `dist` from its own `vite.lib.config.ts`.
 *
 * @param props - Library build props.
 * @param props.packageRoot - Absolute folder of the package.
 * @param props.overrides - The package's adjustments to the inline Vite config.
 */
export async function buildLibrary({ packageRoot, overrides }: BuildLibraryProps) {
  const shared: InlineConfig = { configFile: path.join(packageRoot, 'vite.lib.config.ts') }
  await build(configOverride<InlineConfig>(shared, overrides, mergeConfig))
}

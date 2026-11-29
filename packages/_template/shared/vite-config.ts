import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { defineConfig, mergeConfig, type Alias, type Plugin, type UserConfig } from 'vite'
import { configOverride, type ConfigOverrides } from './overrides.ts'
import { workspaceInfoFromRoot } from './workspace-info.ts'
import { docsPlugin, type DocsPluginProps } from './vite-docs.ts'

// https://vite.dev/plugins/
// https://www.npmjs.com/package/@vitejs/plugin-react
// https://tailwindcss.com/docs/installation/using-vite

export type DemoViteConfigProps = {
  /** Absolute folder of the package, its `import.meta.dirname`. */
  packageRoot: string
  /** The docs plugin's props, other than the package it documents. */
  docs?: Omit<DocsPluginProps, 'packageRoot'>
  /**
   * Merged over the shared config with Vite's `mergeConfig` (objects merge, arrays such as `plugins` add to the shared
   * ones, other values replace them), or a function given the shared config that returns the one to use.
   */
  overrides?: ConfigOverrides<UserConfig>
}

/** The fields of a package's `package.json` {@link packageSourceAliases} reads. */
export type PackageExportsJson = {
  name: string
  exports: Record<string, string | { types: string }>
}

/**
 * Aliases resolving the package's own name to the source of each entry in its `exports`, so a demo that imports the
 * package by name, as its README examples do, shares one copy of each module with the rest of the demo. Each matches
 * exactly, so `@practic/persist` does not also catch `@practic/persist/demo`. Pass them as `resolve.alias` overrides.
 *
 * @param props - Alias props.
 * @param props.packageRoot - Absolute folder of the package.
 * @param props.packageJson - The package's `package.json`.
 */
export function packageSourceAliases({ packageRoot, packageJson }: { packageRoot: string; packageJson: PackageExportsJson }): Alias[] {
  return Object.entries(packageJson.exports).flatMap(([subpath, target]) => {
    if (typeof target !== 'object') return []
    const source = path.resolve(packageRoot, target.types.replace('./dist/', 'src/').replace(/\.d\.ts$/, ''))
    const file = [`${source}.ts`, `${source}.tsx`].find((candidate) => existsSync(candidate))
    return file ? [{ find: new RegExp(`^${packageJson.name}${subpath.slice(1)}$`), replacement: file }] : []
  })
}

/**
 * Fails a page whose `%VITE_…%` placeholder has no value. Vite fills each one from the package's `.env` files or the
 * environment and leaves an unknown one as written, which on a deployed site is a broken link or text, as a site link
 * set per deployment would be when a deployment forgets it.
 */
export function htmlEnvRequired(): Plugin {
  return {
    name: 'practic-html-env-required',
    transformIndexHtml: {
      // after Vite's own replacement of the placeholders it knows
      order: 'post',
      handler: (html) => {
        const missing = [...new Set(html.match(/%VITE_[A-Z0-9_]+%/g))]
        if (missing.length > 0) throw new Error(`index.html needs ${missing.join(', ')}: set it in the environment or in the package's .env files`)
      },
    },
  }
}

/** The folder, beside a package's `package.json`, that `build:site` writes its demo site and docs to. */
export const siteOutFolder = 'out'

/**
 * The browsers the built CSS is written for: the first with `light-dark()`. Vite minifies CSS with Lightning CSS for
 * these; for older ones it rewrites `light-dark()` into variables that follow the system's preference alone, ignoring
 * the mode a page chooses (`useTheme`). The demos app names the same browsers in its `browserslist`, for Next.
 */
export const cssTargets = ['chrome123', 'edge123', 'firefox120', 'safari17.5']

/**
 * The Vite config every package's demo shares: React, Tailwind, the `@` alias to its `src`, its TypeDoc docs under
 * `/docs/`, and previews on the package's port. A package's `vite.lib.config.ts` merges its library build over it.
 *
 * @param props - Demo config props.
 * @param props.packageRoot - Absolute folder of the package.
 * @param props.docs - The docs plugin's props.
 * @param props.overrides - The package's own adjustments.
 */
export function demoViteConfig({ packageRoot, docs, overrides }: DemoViteConfigProps) {
  const shared = defineConfig({
    root: path.join(packageRoot, 'src'),
    appType: 'spa',
    // relative, so the built site works from any folder it is deployed to
    base: './',
    plugins: [react(), tailwindcss(), docsPlugin({ ...docs, packageRoot }), htmlEnvRequired()],
    // `.env` files beside the package's `package.json`, not in `src`, the page's root where Vite would look
    envDir: packageRoot,
    resolve: {
      alias: {
        '@': path.join(packageRoot, 'src'),
      },
    },
    build: {
      // the demo site with its docs, apart from the library in `dist`
      outDir: path.join(packageRoot, siteOutFolder),
      emptyOutDir: true,
      // for the library's CSS too, which `vite.lib.config.ts` builds over this config
      cssTarget: cssTargets,
    },
    // `view:site` and `view:docs` serve the built site or docs on the package's own port
    preview: { port: workspaceInfoFromRoot(packageRoot).port, strictPort: true },
  })
  return configOverride<UserConfig>(shared, overrides, mergeConfig)
}

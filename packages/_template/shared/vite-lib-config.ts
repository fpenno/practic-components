import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import dts from 'unplugin-dts/vite'
import { defineConfig, mergeConfig, type Plugin, type UserConfig } from 'vite'
import { configOverride, type ConfigOverrides } from './overrides.ts'

type DtsOptions = NonNullable<Parameters<typeof dts>[0]>

/** The fields of a package's `package.json` the library build reads. */
export type LibPackageJson = {
  name: string
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
}

export type LibViteConfigProps = {
  /** Absolute folder of the package, its `import.meta.dirname`. */
  packageRoot: string
  /** The package's `package.json`: its name marks the build's plugin, and its dependencies stay external. */
  packageJson: LibPackageJson
  /** The package's demo config (its `vite.config.ts`), whose React, Tailwind and aliases the library shares. */
  demoConfig: UserConfig
  /** The library's entries, by output name, as paths from `src` or absolute, such as `{ demo: 'components/demo/index.ts' }`. */
  entries: Record<string, string>
  /**
   * Entries without React, callable from server code, left without `'use client'`: marked as client modules, Next
   * would hand server components a reference to them instead of the function.
   */
  serverSafeEntries?: readonly string[]
  /**
   * The only entries given `'use client'`, for a package whose entries are mostly server code; every entry not in
   * `serverSafeEntries` gets it unless given.
   */
  clientEntries?: readonly string[]
  /** Declaration options spread over the shared ones; its `exclude` adds to the shared one, which leaves out tests. */
  dts?: DtsOptions
  /**
   * Merged over the shared library config with Vite's `mergeConfig` (objects merge, arrays add, other values replace
   * them), or a function given the shared config that returns the one to use.
   */
  overrides?: ConfigOverrides<UserConfig>
}

/**
 * Gives the relative imports of a package's declarations the file they name, as `./button.js` or `./lib/index.js`.
 * TypeScript keeps them as the source wrote them, without an extension, which bundlers resolve but Node's ESM
 * resolution does not: apps type-checked with `moduleResolution` `node16` or `nodenext`, as servers often are, would
 * read every type behind such an import as `any`. Each import is resolved against the source file the declaration
 * comes from, so a folder gets its `index.js`.
 *
 * @param props - Where the declarations come from and go.
 * @param props.sourceRoot - Absolute `src` folder of the package.
 * @param props.outRoot - Absolute folder the declarations are written to, mirroring `src`.
 * @returns unplugin-dts's `beforeWriteFile` hook.
 */
export function declarationImportsExtend({ sourceRoot, outRoot }: { sourceRoot: string; outRoot: string }): DtsOptions['beforeWriteFile'] {
  const sourceExtensions = ['.ts', '.tsx', '.d.ts']
  return (filePath, content) => {
    if (!filePath.endsWith('.d.ts')) return
    const sourceFolder = path.dirname(path.join(sourceRoot, path.relative(outRoot, filePath)))
    const { importedFiles } = ts.preProcessFile(content, true, true)
    let extended = content
    // from the last import back, so the positions of those before it still hold
    for (const { fileName, pos } of importedFiles.toReversed()) {
      // `.` and `..` are how TypeScript names a folder's index in the types it infers
      if (!/^\.\.?(\/|$)/.test(fileName)) continue
      // `pos` may fall on the quote before the specifier, so the specifier is found from there
      const start = extended.indexOf(fileName, pos)
      const end = start + fileName.length
      const target = path.resolve(sourceFolder, fileName)
      // a source path TypeScript wrote into an inferred type, such as `../server/index.ts`, names the file built from it
      const sourcePath = /\.tsx?$/.test(fileName) && !fileName.endsWith('.d.ts') && existsSync(target)
      const named = sourcePath
        ? fileName.replace(/\.tsx?$/, '.js')
        : sourceExtensions.some((extension) => existsSync(`${target}${extension}`))
          ? `${fileName}.js`
          : sourceExtensions.some((extension) => existsSync(path.join(target, `index${extension}`)))
            ? `${fileName.replace(/\/$/, '')}/index.js`
            : undefined
      if (named) extended = `${extended.slice(0, start)}${named}${extended.slice(end)}`
    }
    return { content: extended }
  }
}

/**
 * The library build every package shares, over its demo config: ES modules into `dist` with declarations and source
 * maps, `'use client'` on each entry React apps import, and the package's dependencies left to the app installing it.
 *
 * @param props - Library config props.
 * @param props.packageRoot - Absolute folder of the package.
 * @param props.packageJson - The package's `package.json`.
 * @param props.demoConfig - The package's demo config.
 * @param props.entries - The library's entries.
 * @param props.serverSafeEntries - Entries left without `'use client'`.
 * @param props.clientEntries - The only entries given `'use client'`.
 * @param props.dts - Declaration options over the shared ones.
 * @param props.overrides - The package's own adjustments.
 */
export function libViteConfig({
  packageRoot,
  packageJson,
  demoConfig,
  entries,
  serverSafeEntries = [],
  clientEntries,
  dts: dtsOptions,
  overrides,
}: LibViteConfigProps) {
  const sourceRoot = path.join(packageRoot, 'src')

  // an entry named like a folder of `src` lands beside that folder's declarations (`dist/x.js` next to
  // `dist/x/index.d.ts`), and TypeScript resolves the declarations' own `../x` imports to the untyped `x.js`, so what
  // they import from it reaches apps as `any`
  const folderEntries = Object.keys(entries).filter((name) => statSync(path.join(sourceRoot, name), { throwIfNoEntry: false })?.isDirectory())
  if (folderEntries.length > 0) {
    const renames = folderEntries.map((name) => `'${name}' as '${name}/index'`).join(', ')
    throw new Error(`${packageJson.name}: entries named like folders of src would untype their declarations; name ${renames}`)
  }

  const externalPackages = [...Object.keys(packageJson.dependencies ?? {}), ...Object.keys(packageJson.peerDependencies ?? {})]

  // unplugin-dts takes one pattern or a list
  const packageExclude = typeof dtsOptions?.exclude === 'string' ? [dtsOptions.exclude] : (dtsOptions?.exclude ?? [])

  const clientDirectivePlugin: Plugin = {
    name: `${packageJson.name}-client-directive`,
    renderChunk: (code, chunk) => {
      if (!chunk.isEntry || serverSafeEntries.includes(chunk.name) || (clientEntries && !clientEntries.includes(chunk.name))) return null
      return { code: `'use client';\n${code}`, map: null }
    },
  }

  // shares React, Tailwind, and the aliases with the dev server config; only library build settings live here
  const shared: UserConfig = mergeConfig(
    demoConfig,
    defineConfig({
      // the dev server serves from `src`; the library builds from the package root so `dist` lands beside it
      root: packageRoot,
      base: './',
      plugins: [
        dts({
          entryRoot: 'src',
          include: ['src'],
          outDirs: 'dist',
          tsconfigPath: './tsconfig.lib.json',
          beforeWriteFile: declarationImportsExtend({ sourceRoot, outRoot: path.join(packageRoot, 'dist') }),
          ...dtsOptions,
          exclude: ['src/**/*.test.ts', 'src/**/*.test.tsx', ...packageExclude],
        }),
        clientDirectivePlugin,
      ],
      build: {
        emptyOutDir: true,
        lib: {
          entry: Object.fromEntries(Object.entries(entries).map(([name, entry]) => [name, path.resolve(sourceRoot, entry)])),
          formats: ['es'],
        },
        outDir: 'dist',
        rolldownOptions: {
          // Node's built-in modules and the package's dependencies are the installing app's; a file read as text (`?raw`)
          // is inlined: the query is Vite's, so a consumer bundling with Turbopack, webpack or esbuild could not resolve it
          external: (id) =>
            id.startsWith('node:') ||
            (!id.endsWith('?raw') && externalPackages.some((packageName) => id === packageName || id.startsWith(`${packageName}/`))),
          output: {
            assetFileNames: 'assets/[name]-[hash][extname]',
            chunkFileNames: 'chunks/[name]-[hash].js',
            entryFileNames: '[name].js',
          },
        },
        sourcemap: true,
      },
    }),
  )
  return configOverride<UserConfig>(shared, overrides, mergeConfig)
}

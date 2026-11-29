import path from 'node:path'
import { Application, TSConfigReader, TypeDocReader, type TypeDocOptions } from 'typedoc'
import type { Connect, Plugin, ViteDevServer } from 'vite'
import { configOverride, type ConfigOverrides } from './overrides.ts'

export type DocsPluginProps = {
  /** Absolute folder of the package, holding its `typedoc.json`. */
  packageRoot: string
  /** The path the docs live under, beside the demo. */
  path?: string
  /**
   * TypeDoc options for the site build, applied over the package's `typedoc.json` (spread over the shared ones), or a
   * function of them. The dev server serves what `bun run build:docs` wrote, which reads `typedoc.json` alone.
   */
  overrides?: ConfigOverrides<TypeDocOptions>
}

/**
 * Starts TypeDoc with the package's own `typedoc.json` and `tsconfig.json`, so the docs match `bun run build:docs`,
 * with the package's overrides applied after them.
 *
 * @param props - Docs plugin props.
 * @param props.packageRoot - Absolute folder of the package being documented.
 * @param props.overrides - TypeDoc options applied over the files'.
 */
function docsApplication({ packageRoot, overrides }: Pick<DocsPluginProps, 'packageRoot' | 'overrides'>) {
  const shared: TypeDocOptions = { options: path.join(packageRoot, 'typedoc.json'), tsconfig: path.join(packageRoot, 'tsconfig.json') }
  return Application.bootstrapWithPlugins(
    configOverride(shared, overrides, (base, own) => ({ ...base, ...own })),
    [new TypeDocReader(), new TSConfigReader()],
  )
}

/**
 * The folder `bun run build:docs` writes the package's docs to: the `out` of its `typedoc.json`, read by TypeDoc's own
 * reader as the command reads it (following `extends`, resolved from the file declaring it), without converting anything.
 *
 * @param packageRoot - Absolute folder of the package, holding its `typedoc.json`.
 */
export async function docsBuiltDir(packageRoot: string) {
  const app = await Application.bootstrap({ options: path.join(packageRoot, 'typedoc.json') }, [new TypeDocReader()])
  return app.options.getValue('out')
}

/** The page shown where a package's docs belong while `bun run build:docs` has not written them. */
export const docsMissingPage =
  '<!doctype html><title>Docs not built</title><p>The docs are not built yet. Run <code>bun run build:docs</code> in this package, then reload.</p>'

/**
 * Serves the built docs folder under `/docs/` on the dev server, as a static host would serve the built site, and a
 * page saying how to build them while the folder has none.
 *
 * @param docsDir - Absolute folder `bun run build:docs` writes to.
 * @param mount - The URL path the docs are mounted at, such as `/docs`.
 */
function docsMiddleware(docsDir: string, mount: string): Connect.NextHandleFunction {
  return (req, res) => {
    // TypeDoc's pages link their assets relatively, so the folder needs its trailing slash
    if (req.originalUrl?.split('?')[0] === mount) {
      res.writeHead(301, { Location: `${mount}/` })
      res.end()
      return
    }

    const { pathname } = new URL(req.url ?? '/', 'http://localhost')
    const filePath = path.join(docsDir, decodeURIComponent(pathname), pathname.endsWith('/') ? 'index.html' : '')
    const file = Bun.file(filePath)

    void file.exists().then(async (exists) => {
      if (!exists || !filePath.startsWith(docsDir)) {
        res.statusCode = 404
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        // the docs are built on request, not by the dev server, so a missing index means they were never built
        res.end(pathname === '/' ? docsMissingPage : 'Not found.')
        return
      }
      res.setHeader('Content-Type', file.type)
      // rewritten by each `build:docs`, so never served stale
      res.setHeader('Cache-Control', 'no-cache')
      res.end(Buffer.from(await file.arrayBuffer()))
    })
  }
}

/**
 * Puts the package's TypeDoc docs beside its demo under `/docs/`, so both are seen together: the dev server serves what
 * `bun run build:docs` last wrote, generating nothing itself so it starts at once, and the site build writes them into
 * its output for one deployment. The library build is left alone, since the docs are not part of the published package.
 *
 * @param props - Docs plugin props.
 * @param props.packageRoot - Absolute folder of the package, holding its `typedoc.json`.
 * @param props.path - The path the docs live under, `docs` unless given.
 * @param props.overrides - TypeDoc options applied over the package's `typedoc.json`.
 */
export function docsPlugin({ packageRoot, path: docsPath = 'docs', overrides }: DocsPluginProps): Plugin {
  let outDir = ''

  return {
    name: 'practic-docs',
    apply: (config, { command }) => command === 'serve' || !config.build?.lib,
    configResolved: (config) => {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    configureServer: async (server: ViteDevServer) => {
      const mount = `${server.config.base}${docsPath}`
      server.middlewares.use(mount, docsMiddleware(await docsBuiltDir(packageRoot), mount))
    },
    writeBundle: async () => {
      const app = await docsApplication({ packageRoot, overrides })
      const project = await app.convert()
      if (!project) throw new Error('TypeDoc could not convert the package, see the errors above')
      await app.generateDocs(project, path.join(outDir, docsPath))
    },
  }
}

import { createServer as createHttpServer, type RequestListener } from 'node:http'
import path from 'node:path'
import { createServer as createViteServer, mergeConfig, type InlineConfig, type ViteDevServer } from 'vite'
import { configOverride, type ConfigOverrides } from './overrides.ts'
import { workspaceInfoFromRoot } from './workspace-info.ts'

export type DevServerProps = {
  /** Absolute folder of the package or app, its `import.meta.dirname`. */
  packageRoot: string
  /** Port to serve on; otherwise `PORT` from the environment, then the package's port in `workspace-info.ts`. */
  port?: number
  /**
   * The listener for every request, given the Vite server, for a package or app that answers some requests itself,
   * such as an API, and hands the rest to `vite.middlewares`; Vite answers all of them unless given.
   */
  requestListener?: (vite: ViteDevServer) => RequestListener
  /** Merged over the server's inline Vite config with `mergeConfig`, or a function given it that returns the one to use. */
  overrides?: ConfigOverrides<InlineConfig>
}

/**
 * Serves a package's demo or an app, with hot reload over the same port, from its own `vite.config.ts`.
 *
 * @param props - Dev server props.
 * @param props.packageRoot - Absolute folder of the package or app.
 * @param props.port - Port to serve on.
 * @param props.requestListener - The listener for every request, given the Vite server.
 * @param props.overrides - The package's adjustments to the inline Vite config.
 */
export async function startDevServer({ packageRoot, port, requestListener, overrides }: DevServerProps) {
  const listenPort = port ?? (Number(process.env.PORT) || workspaceInfoFromRoot(packageRoot).port)
  const server = createHttpServer()

  const shared: InlineConfig = {
    configFile: path.join(packageRoot, 'vite.config.ts'),
    server: {
      middlewareMode: true,
      ws: { server },
    },
    appType: 'spa',
  }
  const vite = await createViteServer(configOverride<InlineConfig>(shared, overrides, mergeConfig))

  server.on('request', requestListener ? requestListener(vite) : vite.middlewares)

  server.listen(listenPort, () => {
    console.log(`🚀 Server running at http://localhost:${listenPort}`)
  })
}

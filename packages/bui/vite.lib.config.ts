import { readdirSync } from 'node:fs'
import path from 'node:path'
// imported by path from the package: Vite bundles its config without the tsconfig `@root` path
import { libViteConfig } from '../_template/shared/vite-lib-config.ts'
import packageJson from './package.json' with { type: 'json' }
import demoConfig from './vite.config.ts'

const styledRoot = path.resolve(import.meta.dirname, 'src/components/base-ui/styled')
const styledEntries = Object.fromEntries(
  readdirSync(styledRoot, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.tsx'))
    .map((entry) => {
      const name = path.basename(entry.name, '.tsx')
      return [`base-ui/styled/${name}`, path.join(styledRoot, entry.name)]
    }),
)

export default libViteConfig({
  packageRoot: import.meta.dirname,
  packageJson,
  demoConfig,
  entries: {
    app: 'components/app/index.ts',
    'base-ui/index': 'components/base-ui/index.ts',
    'base-ui/styled/index': 'components/base-ui/styled/index.ts',
    demo: 'components/demo/index.ts',
    'lib/index': 'lib/index.ts',
    persist: 'components/persist/index.ts',
    showcase: 'components/demo/showcase.ts',
    tailwind: 'lib/tailwind-compile.ts',
    'widgets/index': 'widgets/index.ts',
    'widgets/css/index': 'widgets/css/index.ts',
    ...styledEntries,
  },
  serverSafeEntries: ['lib/index'],
  overrides: {
    // the Tailwind plugin maps the CSS it generates only under this setting, in builds too, so the demo's stylesheet gets
    // a source map like the rest of the library instead of breaking the chain
    css: { devSourcemap: true },
    build: {
      rolldownOptions: {
        // Vite's CSS plugin emits no source map for `?inline` CSS, which it turns into a string the showcase injects into
        // its frame: there is no code to map, so that one warning is dropped and every other log passes through
        onLog: (level, log, handler) => {
          if (log.code === 'SOURCEMAP_BROKEN' && log.plugin === 'vite:css' && log.id?.endsWith('.css?inline')) return
          handler(level, log)
        },
        output: {
          // the themes' text in a file of its own, which apps' bundlers drop, the package being free of side effects,
          // when they import other helpers of `@practic/bui/lib`; inlined in `lib/index.js`, it reached every app using `cn`
          codeSplitting: {
            groups: [{ name: 'theme-sources', test: /lib\/theme-sources\.ts$|base-ui\/themes\/[^/]+\.css\?raw$/ }],
          },
        },
      },
    },
  },
})

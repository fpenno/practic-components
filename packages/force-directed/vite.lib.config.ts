// imported by path from the package: Vite bundles its config without the tsconfig `@root` path
import { libViteConfig } from '../_template/shared/vite-lib-config.ts'
import packageJson from './package.json' with { type: 'json' }
import demoConfig from './vite.config.ts'

export default libViteConfig({
  packageRoot: import.meta.dirname,
  packageJson,
  demoConfig,
  entries: {
    demo: 'components/demo/index.ts',
    'html-in-canvas': 'components/force-graph/html-in-canvas.tsx',
    index: 'components/force-graph/index.ts',
    'layout/index': 'layout/index.ts',
  },
  // entries that run anywhere: no React, so no client directive, which would turn their functions into client references
  // that server code cannot call
  serverSafeEntries: ['layout/index'],
})

// imported by path from the package: Vite bundles its config without the tsconfig `@root` path
import { libViteConfig } from '../_template/shared/vite-lib-config.ts'
import packageJson from './package.json' with { type: 'json' }
import demoConfig from './vite.config.ts'

export default libViteConfig({
  packageRoot: import.meta.dirname,
  packageJson,
  demoConfig,
  entries: {
    'core/index': 'core/index.ts',
    demo: 'components/demo/index.ts',
    'tsconfig-builder': 'components/tsconfig-builder/index.ts',
  },
  // the entry that runs anywhere: no React, so no client directive, which would turn its functions into client references
  // that server code cannot call
  serverSafeEntries: ['core/index'],
})

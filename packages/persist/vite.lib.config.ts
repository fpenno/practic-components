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
    persist: 'components/persist/index.ts',
  },
  serverSafeEntries: ['core/index'],
  // the README examples and the test's module declaration are type-checked, not published
  dts: { exclude: ['src/components/demo/**', 'src/core/registry-copies.d.ts'] },
})

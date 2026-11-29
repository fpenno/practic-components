// imported by path from the package: Vite bundles its config without the tsconfig `@root` path
import { libViteConfig } from '../_template/shared/vite-lib-config.ts'
import packageJson from './package.json' with { type: 'json' }
import demoConfig from './vite.config.ts'

export default libViteConfig({
  packageRoot: import.meta.dirname,
  packageJson,
  demoConfig,
  entries: {
    passkey: 'components/passkey/index.ts',
    ui: 'components/passkey-ui/index.ts',
    demo: 'components/demo/index.ts',
    'server/index': 'server/index.ts',
    'adapters/fetch': 'adapters/fetch.ts',
    'adapters/node': 'adapters/node.ts',
    'channels/index': 'channels/index.ts',
    'channels/console': 'channels/console.ts',
    'channels/outbox': 'channels/outbox.ts',
    'limiters/index': 'limiters/index.ts',
    'limiters/memory': 'limiters/memory.ts',
    'limiters/storage': 'limiters/storage.ts',
    'protocol/index': 'protocol/index.ts',
    'storage/index': 'storage/index.ts',
    'storage/contract': 'storage/contract.ts',
    'storage/filesystem': 'storage/filesystem.ts',
    'storage/json-document': 'storage/json-document.ts',
    'storage/memory': 'storage/memory.ts',
    'translations/index': 'translations/index.ts',
  },
  // only the entries a React tree imports are client modules; the server, storage and other runtime entries run in Node,
  // Bun, Deno or a Lambda, where the directive means nothing
  clientEntries: ['passkey', 'ui', 'demo'],
  dts: { exclude: ['src/**/test-support.ts'] },
})

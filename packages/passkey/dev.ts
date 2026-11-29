import { adapterFetch } from '@/adapters/fetch'
import { adapterNode } from '@/adapters/node'
import { startDevServer } from '@root/packages/_template/shared/dev-server.ts'
import { storageFilesystem } from '@practic/passkey/storage/filesystem'
import { passkeyDemoServer } from './demo-server'
import path from 'node:path'

const passkey = await passkeyDemoServer({ root: storageFilesystem({ path: path.join(import.meta.dirname, '.data', 'passkey.json') }) })

await startDevServer({
  packageRoot: import.meta.dirname,
  // the demo's passkey API answers `/api/`; Vite serves the rest
  requestListener: (vite) => adapterNode({ prefix: '/api/', handle: adapterFetch(passkey), fallback: vite.middlewares }),
})

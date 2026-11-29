import { adapterFetch } from '@practic/passkey/adapters/fetch'
import { passkeyServer } from '@practic/passkey/server'

/**
 * The README's server: the passkey endpoint in `Bun.serve`, with every default: accounts in `.data/passkey.json`, codes
 * printed to the console, and sign-up open.
 */
const passkey = adapterFetch(passkeyServer())

Bun.serve({
  port: Number(Bun.env.PORT ?? 3001),
  // the client's IP address, which the rate limits count per
  fetch: async (request, server) =>
    (await passkey(request, { ip: server.requestIP(request)?.address })) ?? new Response('Not Found', { status: 404 }),
})

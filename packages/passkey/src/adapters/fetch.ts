import { schemaJson, type Json } from '../lib/json'
import { passkeyEndpoint } from '../protocol/actions'
import type { PasskeyContext, PasskeyServer } from '../server/passkey-server'

/** What the runtime knows about a request beyond the request itself, such as `server.requestIP(request)` in Bun. */
export type AdapterFetchInfo = {
  /** The client's IP address, as the connection shows it. */
  ip?: string
}

/** A Fetch API handler that answers some requests and returns `undefined` for the rest. */
export type AdapterFetchHandler = (request: Request, info?: AdapterFetchInfo) => Promise<Response | undefined>

export type AdapterFetchOptions = {
  /** Path the endpoint answers on; `/api/passkey` unless given. */
  path?: string
  /**
   * Whether a proxy in front, such as a load balancer, gives the client's IP address: then it is the last entry of
   * `X-Forwarded-For`, which that proxy appends, instead of the connection's. Leave it off when nothing in front sets the
   * header, since a client could write it.
   */
  trustProxy?: boolean
}

/**
 * The client's IP address: the last `X-Forwarded-For` entry behind a trusted proxy, otherwise the connection's.
 *
 * @param request - Incoming request.
 * @param info - What the runtime knows about the connection.
 * @param trustProxy - Whether a proxy in front sets the header.
 */
function clientIp(request: Request, info: AdapterFetchInfo | undefined, trustProxy: boolean) {
  const forwarded = trustProxy ? request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() : undefined
  return forwarded || info?.ip
}

/**
 * Read a request body as JSON, or `undefined` when it is not JSON.
 *
 * @param request - Incoming request.
 */
async function readJson(request: Request): Promise<Json | undefined> {
  try {
    return schemaJson.parse(await request.json())
  } catch {
    return undefined
  }
}

/**
 * The CORS headers that let a page on another origin read the answer, or none for a same-origin request or an origin no
 * app accepts, which the browser then refuses to expose.
 *
 * @param server - The passkey server.
 * @param origin - The request's `Origin` header.
 * @param context - Where the request was sent.
 */
async function corsHeaders(server: PasskeyServer, origin: string | undefined, context: PasskeyContext): Promise<Record<string, string>> {
  if (origin === undefined || !(await server.allowsOrigin(origin, context))) return {}
  // credentials, so the session cookie travels to an endpoint on another origin of the same site
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' }
}

/**
 * Serve the passkey endpoint from any runtime that speaks the Fetch API: `Bun.serve`, `Deno.serve` or Cloudflare
 * Workers; runtimes that pass events instead, such as a Lambda, call `server.process` directly. Requests to other paths are left to the host, as `undefined`. Pages on other
 * origins call it when an app lists their origin: the CORS preflight is answered here, and each action is held to its
 * own app's origins.
 *
 * @param server - The passkey server.
 * @param options - Path the endpoint answers on, and whether a proxy in front gives the client's IP address.
 */
export function adapterFetch(server: PasskeyServer, { path = passkeyEndpoint, trustProxy = false }: AdapterFetchOptions = {}): AdapterFetchHandler {
  return async (request, info) => {
    const url = new URL(request.url)
    if (url.pathname !== path) return undefined
    const header = (name: string) => request.headers.get(name) ?? undefined
    const context: PasskeyContext = {
      host: url.host,
      origin: header('origin'),
      cookie: header('cookie'),
      authorization: header('authorization'),
      ip: clientIp(request, info, trustProxy),
    }
    const cors = await corsHeaders(server, context.origin, context)

    if (request.method === 'OPTIONS') {
      const preflight =
        Object.keys(cors).length > 0
          ? {
              ...cors,
              'Access-Control-Allow-Methods': 'POST',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization',
              'Access-Control-Max-Age': '600',
            }
          : {}
      return new Response(null, { status: 204, headers: preflight })
    }
    if (request.method !== 'POST') {
      return Response.json(
        { error: { code: 'invalid-request', message: 'Send actions with POST.' } },
        { status: 405, headers: { ...cors, Allow: 'POST, OPTIONS' } },
      )
    }
    const body = await readJson(request)
    if (body === undefined)
      return Response.json({ error: { code: 'invalid-request', message: 'The request body is not JSON.' } }, { status: 400, headers: cors })
    const { status, body: answer, headers } = await server.process(body, context)
    return Response.json(answer, { status, headers: { ...cors, ...headers } })
  }
}

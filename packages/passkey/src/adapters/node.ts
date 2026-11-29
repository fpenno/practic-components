import type { IncomingMessage, ServerResponse } from 'node:http'
import { buffer } from 'node:stream/consumers'
import type { AdapterFetchHandler } from './fetch'

/** A Node request listener, such as Vite's `middlewares` in middleware mode. */
export type AdapterNodeListener = (request: IncomingMessage, response: ServerResponse) => void

/** A Node listener that is also Express or Connect middleware: requests it does not answer go to `next`. */
export type AdapterNodeMiddleware = (request: IncomingMessage, response: ServerResponse, next?: () => void) => void

export type AdapterNodeOptions = {
  /** Path prefix the handler owns, such as `/api/`; its requests never reach the fallback. */
  prefix: string
  /** Answers requests under the prefix, such as `adapterFetch(server)`. */
  handle: AdapterFetchHandler
  /** Answers every other request, such as a dev server's pages; Express's `next` does when it is not given. */
  fallback?: AdapterNodeListener
}

/**
 * Convert a Node request to a Fetch API one, reading its body in full.
 *
 * @param request - Incoming Node request.
 */
async function toFetchRequest(request: IncomingMessage) {
  const method = request.method ?? 'GET'
  const headers = new Headers()
  for (const [name, value] of Object.entries(request.headers)) {
    for (const item of Array.isArray(value) ? value : [value]) if (item !== undefined) headers.append(name, item)
  }
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)
  const body = method === 'GET' || method === 'HEAD' ? undefined : await buffer(request)
  return new Request(url, { method, headers, body })
}

/**
 * Write a Fetch API response through Node's response interface.
 *
 * @param source - Response from the handler.
 * @param target - Node response to write.
 */
async function sendResponse(source: Response, target: ServerResponse) {
  source.headers.forEach((value, name) => {
    if (name !== 'set-cookie') target.setHeader(name, value)
  })
  // cookies stay separate headers, which a joined value would merge into one
  const cookies = source.headers.getSetCookie()
  if (cookies.length > 0) target.setHeader('Set-Cookie', cookies)
  target.writeHead(source.status)
  target.end(Buffer.from(await source.arrayBuffer()))
}

/**
 * Mount a Fetch API handler, such as `adapterFetch(server)`, in a Node server beside another listener, or in Express as
 * middleware (`app.use(adapterNode({ prefix, handle }))`, before any body parser, since it reads the body itself). One
 * listener routes each request, so a handled response is never also passed on to the fallback, whose middlewares would
 * set headers on a response that is already sent.
 *
 * @param options - Prefix the handler owns, the handler, and the listener for everything else.
 */
export function adapterNode({ prefix, handle, fallback }: AdapterNodeOptions): AdapterNodeMiddleware {
  return (request, response, next) => {
    if (!(request.url ?? '/').startsWith(prefix)) {
      if (fallback) fallback(request, response)
      else if (next) next()
      else void sendResponse(new Response('Not Found', { status: 404 }), response)
      return
    }

    void toFetchRequest(request)
      .then(async (fetchRequest) => (await handle(fetchRequest, { ip: request.socket.remoteAddress })) ?? new Response('Not Found', { status: 404 }))
      .catch((error: Error) => {
        console.error(error)
        return new Response('Internal Server Error', { status: 500 })
      })
      .then((fetchResponse) => sendResponse(fetchResponse, response))
  }
}

import { afterAll, describe, expect, test } from 'bun:test'
import { createServer } from 'node:http'
import { passkeyCollections } from '../protocol/records'
import { passkeyServer } from '../server/passkey-server'
import { storageMemory } from '../storage/memory'
import { adapterFetch } from './fetch'
import { adapterNode } from './node'

const handle = adapterFetch(passkeyServer({ root: storageMemory() }))
const post = (path: string, body: string, method = 'POST') =>
  handle(new Request(`http://localhost${path}`, { method, body: method === 'GET' ? undefined : body }))

describe('adapterFetch', () => {
  test('answers its path only, and leaves the rest to the host', async () => {
    expect(await post('/other', '{}')).toBeUndefined()
    expect((await post('/api/passkey', JSON.stringify({ action: 'info' })))?.status).toBe(200)
  })

  test('refuses other methods, and bodies that are not JSON', async () => {
    const get = await post('/api/passkey', '', 'GET')
    expect(get?.status).toBe(405)
    expect(get?.headers.get('allow')).toBe('POST, OPTIONS')
    expect((await post('/api/passkey', 'not json'))?.status).toBe(400)
  })

  test('answers on another path when told to', async () => {
    const moved = adapterFetch(passkeyServer({ root: storageMemory() }), { path: '/auth' })
    expect((await moved(new Request('http://localhost/auth', { method: 'POST', body: '{"action":"info"}' })))?.status).toBe(200)
  })
})

/**
 * An endpoint over a server that allows one request per IP address a minute.
 *
 * @param options - Whether a proxy in front gives the client's IP address.
 */
async function strict(options: Parameters<typeof adapterFetch>[1] = {}) {
  const root = storageMemory()
  await root.create(passkeyCollections.settings, 'app', { limits: { requestsPerIp: { limit: 1, windowSeconds: 60 } } })
  return adapterFetch(passkeyServer({ root }), options)
}
const info = (forwardedFor?: string) =>
  new Request('http://localhost/api/passkey', {
    method: 'POST',
    headers: forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {},
    body: '{"action":"info"}',
  })

describe('the client IP address', () => {
  test('is the connection’s, as the runtime gives it', async () => {
    const endpoint = await strict()
    expect((await endpoint(info(), { ip: '203.0.113.1' }))?.status).toBe(200)
    expect((await endpoint(info(), { ip: '203.0.113.1' }))?.status).toBe(429)
    expect((await endpoint(info(), { ip: '203.0.113.2' }))?.status).toBe(200)
  })

  test('ignores X-Forwarded-For, which a client could write, unless a proxy in front is trusted', async () => {
    const endpoint = await strict()
    expect((await endpoint(info('198.51.100.1'), { ip: '203.0.113.1' }))?.status).toBe(200)
    expect((await endpoint(info('198.51.100.2'), { ip: '203.0.113.1' }))?.status).toBe(429)
  })

  test('behind a trusted proxy, is the last X-Forwarded-For entry, the one the proxy appended', async () => {
    const endpoint = await strict({ trustProxy: true })
    expect((await endpoint(info('6.6.6.6, 198.51.100.1'), { ip: '10.0.0.1' }))?.status).toBe(200)
    expect((await endpoint(info('7.7.7.7, 198.51.100.1'), { ip: '10.0.0.1' }))?.status).toBe(429)
    expect((await endpoint(info('198.51.100.2'), { ip: '10.0.0.1' }))?.status).toBe(200)
  })
})

describe('adapterNode', () => {
  const servers: ReturnType<typeof createServer>[] = []
  afterAll(() => servers.forEach((server) => server.close()))

  /**
   * Serve a listener on a free port.
   *
   * @param listener - Node request listener.
   */
  const serve = async (listener: Parameters<typeof createServer>[1]) => {
    const server = createServer(listener)
    servers.push(server)
    await new Promise<void>((resolve) => server.listen(0, resolve))
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('The server has no port')
    return `http://localhost:${address.port}`
  }

  test('answers under its prefix, and passes the rest to the fallback', async () => {
    const origin = await serve(adapterNode({ prefix: '/api/', handle, fallback: (_request, response) => response.end('page') }))

    const answer = await fetch(`${origin}/api/passkey`, { method: 'POST', body: '{"action":"info"}' })
    expect(await answer.json()).toEqual({ signup: 'open' })
    expect(await (await fetch(`${origin}/index.html`)).text()).toBe('page')
  })

  test('works as Express middleware, calling next for the rest', async () => {
    const middleware = adapterNode({ prefix: '/api/', handle })
    const origin = await serve((request, response) => middleware(request, response, () => response.end('next')))

    expect(await (await fetch(`${origin}/elsewhere`)).text()).toBe('next')
    expect((await fetch(`${origin}/api/passkey`, { method: 'POST', body: '{"action":"info"}' })).status).toBe(200)
  })

  test('passes the session cookie on as its own header', async () => {
    const origin = await serve(
      adapterNode({
        prefix: '/api/',
        handle: () =>
          Promise.resolve(
            new Response('{}', {
              headers: [
                ['Set-Cookie', 'a=1; HttpOnly'],
                ['Set-Cookie', 'b=2'],
              ],
            }),
          ),
      }),
    )
    expect((await fetch(`${origin}/api/passkey`, { method: 'POST', body: '{}' })).headers.getSetCookie()).toEqual(['a=1; HttpOnly', 'b=2'])
  })

  test('passes on the connection’s IP address', async () => {
    const origin = await serve(adapterNode({ prefix: '/api/', handle: await strict() }))
    const request = () => fetch(`${origin}/api/passkey`, { method: 'POST', body: '{"action":"info"}' })
    expect((await request()).status).toBe(200)
    expect((await request()).status).toBe(429)
  })

  test('answers 404 for the rest when it has neither a fallback nor next', async () => {
    const origin = await serve(adapterNode({ prefix: '/api/', handle }))
    expect((await fetch(`${origin}/elsewhere`)).status).toBe(404)
  })
})

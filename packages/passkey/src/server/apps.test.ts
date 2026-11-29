import { describe, expect, test } from 'bun:test'
import { adapterFetch } from '../adapters/fetch'
import { channelOutbox } from '../channels/outbox'
import { passkeyCollections, type PasskeyApp } from '../protocol/records'
import { schemaPasskeyError, schemaPasskeyResponses as responses } from '../protocol/actions'
import { storageRecord, type StorageEngine } from '../storage/engine'
import { storageMemory } from '../storage/memory'
import { storageMigrate } from '../storage/migrate'
import { storageNamespace } from '../storage/namespace'
import { passkeyServer } from './passkey-server'
import { createDevice, post, type Answer, type PostOptions } from './test-support'

const appOrigin = 'https://app-a.example'

/**
 * A root store, engines registered by name with one memory store per namespace, and an endpoint over them.
 *
 * @param apps - App records to write to the root store, by id.
 */
async function setup(apps: Record<string, Partial<Omit<PasskeyApp, 'origins'>> & { origins?: string[] }> = {}) {
  const root = storageMemory()
  const made = new Map<string, StorageEngine>()
  const memory = (namespace: string) => {
    const engine = made.get(namespace) ?? storageMemory()
    made.set(namespace, engine)
    return engine
  }
  for (const [id, app] of Object.entries(apps)) await root.create(passkeyCollections.apps, id, storageRecord(app))
  const outbox = channelOutbox({ log: false })
  const endpoint = adapterFetch(passkeyServer({ root, engines: { memory }, channels: { default: outbox } }))

  const send = (body: object, options?: PostOptions) => post(endpoint, body, options)
  const refused = (answer: Answer) => schemaPasskeyError.parse(answer.body).error.code

  /**
   * Sign up an address in an app with a new device, from a page on the origin given.
   *
   * @param app - App id.
   * @param address - Address.
   * @param pageOrigin - Origin of the page; the test origin unless given.
   * @param deviceOrigin - Origin the device's browser reports in what it signs; the page's unless given.
   */
  const signUp = async (app: string, address: string, pageOrigin?: string, deviceOrigin = pageOrigin) => {
    const options = pageOrigin === undefined ? {} : { pageOrigin }
    await send({ app, action: 'send-code', address }, options)
    const code = outbox.messages(address)[0]?.code ?? ''
    const registerOptions = responses['register-options'].parse((await send({ app, action: 'register-options', address, code }, options)).body)
    const device = await createDevice(deviceOrigin)
    const registered = await send(
      { app, action: 'register', challenge: registerOptions.challenge, registration: device.register(registerOptions) },
      options,
    )
    return { device, registered }
  }

  /**
   * Sign in to an app with a device.
   *
   * @param app - App id.
   * @param device - Device that signs.
   * @param pageOrigin - Origin of the page; the test origin unless given.
   */
  const signIn = async (app: string, device: Awaited<ReturnType<typeof createDevice>>, pageOrigin?: string) => {
    const options = pageOrigin === undefined ? {} : { pageOrigin }
    const { challenge } = responses['sign-in-options'].parse((await send({ app, action: 'sign-in-options' }, options)).body)
    return send({ app, action: 'sign-in', challenge, authentication: await device.sign(challenge) }, options)
  }

  return { root, memory, endpoint, send, refused, signUp, signIn }
}

describe('apps', () => {
  test('the default app needs no record and keeps its records at the root', async () => {
    const { root, signUp } = await setup()
    expect((await signUp('default', 'ana@example.com')).registered.status).toBe(200)
    expect(await root.get(passkeyCollections.accounts, 'ana@example.com')).toBeDefined()
  })

  test('an app without a record is unknown', async () => {
    const { send, refused } = await setup()
    expect(refused(await send({ app: 'nobody', action: 'info' }))).toBe('unknown-app')
  })

  test('an app that names no store keeps its records in the root store, under its id, apart from the default app', async () => {
    const { root, signUp, signIn } = await setup({ shop: {} })
    const { device } = await signUp('shop', 'ana@example.com')

    expect(await root.get(`shop/${passkeyCollections.accounts}`, 'ana@example.com')).toBeDefined()
    expect(await root.get(passkeyCollections.accounts, 'ana@example.com')).toBeUndefined()
    expect((await signIn('shop', device)).status).toBe(200)
    // the same passkey means nothing to another app
    expect((await signIn('default', device)).status).toBe(404)
  })

  test('an app keeps its configuration and data in the engines its record names', async () => {
    const { root, memory, signUp, send } = await setup({
      shop: { config: { engine: 'memory', namespace: 'shop-config' }, data: { engine: 'memory', namespace: 'shop-data' } },
    })
    await memory('shop-config').create(passkeyCollections.settings, 'app', { signup: 'invited' })

    expect(responses.info.parse((await send({ app: 'shop', action: 'info' })).body)).toEqual({ signup: 'invited' })
    expect(responses.info.parse((await send({ action: 'info' })).body)).toEqual({ signup: 'open' })

    await memory('shop-config').create(passkeyCollections.access, '@example.com', { pattern: '@example.com', rule: 'allowed' })
    await signUp('shop', 'ana@example.com')
    expect(await memory('shop-data').get(passkeyCollections.accounts, 'ana@example.com')).toBeDefined()
    expect((await root.list(passkeyCollections.accounts)).length).toBe(0)
  })

  test('an app naming an engine the server does not register fails the server, not the request', async () => {
    const { send } = await setup({ shop: { data: { engine: 'postgres', namespace: 'shop' } } })
    const quiet = console.error
    console.error = () => undefined
    const answer = await send({ app: 'shop', action: 'send-code', address: 'ana@example.com' })
    console.error = quiet
    expect(answer.status).toBe(500)
  })

  test('moving an app to another engine keeps its accounts signing in', async () => {
    const { root, memory, signUp, signIn } = await setup({ shop: {} })
    const { device } = await signUp('shop', 'ana@example.com')

    // the app's part of the root store, copied as it is to the engine it moves to
    await storageMigrate(storageNamespace(root, 'shop'), memory('shop-moved'), [passkeyCollections.accounts, passkeyCollections.credentials])
    await root.update(passkeyCollections.apps, 'shop', { data: { engine: 'memory', namespace: 'shop-moved' } })

    expect((await signIn('shop', device)).status).toBe(200)
  })
})

describe('origins', () => {
  test('an app with origins refuses requests from any other page', async () => {
    const { send, refused } = await setup({ shop: { origins: [appOrigin] } })
    expect((await send({ app: 'shop', action: 'info' }, { pageOrigin: appOrigin })).status).toBe(200)
    expect(refused(await send({ app: 'shop', action: 'info' }, { pageOrigin: 'https://evil.example' }))).toBe('origin-not-allowed')
  })

  test('a page on an app’s origin signs up and in through an endpoint on another host', async () => {
    const { signUp, signIn } = await setup({ shop: { origins: [appOrigin] } })
    const { device, registered } = await signUp('shop', 'ana@example.com', appOrigin)

    expect(registered.status).toBe(200)
    expect((await signIn('shop', device, appOrigin)).status).toBe(200)
  })

  test('what the device signed on another origin is refused, even when the request claims the app’s origin', async () => {
    const { refused, signUp } = await setup({ shop: { origins: [appOrigin] } })
    const phished = await signUp('shop', 'bob@example.com', appOrigin, 'https://evil.example')

    expect(refused(phished.registered)).toBe('verification-failed')
  })

  test('the default app accepts any origin on the request’s host name, and refuses others', async () => {
    const { send, refused } = await setup()
    expect((await send({ action: 'info' }, { pageOrigin: 'http://localhost:5173' })).status).toBe(200)
    expect(refused(await send({ action: 'info' }, { pageOrigin: 'https://evil.example' }))).toBe('origin-not-allowed')
  })
})

describe('CORS', () => {
  /**
   * Send a preflight from a page.
   *
   * @param endpoint - The endpoint.
   * @param pageOrigin - Origin of the page.
   */
  const preflight = (endpoint: Awaited<ReturnType<typeof setup>>['endpoint'], pageOrigin: string) =>
    endpoint(
      new Request('http://auth.example/api/passkey', { method: 'OPTIONS', headers: { Origin: pageOrigin, 'Access-Control-Request-Method': 'POST' } }),
    )

  test('a preflight is allowed for an origin some app lists, and for none other', async () => {
    const { endpoint } = await setup({ shop: { origins: [appOrigin] } })
    const allowed = await preflight(endpoint, appOrigin)
    expect(allowed?.status).toBe(204)
    expect(allowed?.headers.get('access-control-allow-origin')).toBe(appOrigin)
    expect(allowed?.headers.get('access-control-allow-methods')).toBe('POST')
    // the session travels as a cookie on the same site, or as a bearer token from another one
    expect(allowed?.headers.get('access-control-allow-credentials')).toBe('true')
    expect(allowed?.headers.get('access-control-allow-headers')).toBe('Content-Type, Authorization')

    expect((await preflight(endpoint, 'https://evil.example'))?.headers.get('access-control-allow-origin')).toBeNull()
  })

  test('an answer to an allowed origin carries its CORS header', async () => {
    const { endpoint } = await setup({ shop: { origins: [appOrigin] } })
    const answer = await endpoint(
      new Request('http://auth.example/api/passkey', {
        method: 'POST',
        headers: { Origin: appOrigin },
        body: JSON.stringify({ app: 'shop', action: 'info' }),
      }),
    )

    expect(answer?.status).toBe(200)
    expect(answer?.headers.get('access-control-allow-origin')).toBe(appOrigin)
    expect(answer?.headers.get('access-control-allow-credentials')).toBe('true')
  })
})

// shared by the server's tests, never shipped: a software authenticator and a way to post actions as a browser does
import { utils, type AuthenticationJSON, type RegistrationJSON } from '@passwordless-id/webauthn'
import { expect } from 'bun:test'
import type { z } from 'zod'
import { adapterFetch } from '../adapters/fetch'
import { channelOutbox } from '../channels/outbox'
import { schemaJson, type Json } from '../lib/json'
import { passkeyEndpoint, schemaPasskeyError, schemaPasskeyResponses as responses, type PasskeyResponses } from '../protocol/actions'
import { passkeyAddressNormalize } from '../protocol/address'
import { storageMemory } from '../storage/memory'
import { passkeyServer, type PasskeyServerOptions } from './passkey-server'

/** Host the test endpoint answers on. */
export const host = 'localhost:3000'
/** Origin the test pages run on. */
export const origin = `http://${host}`

/**
 * Encode a raw P-256 signature (`r‖s`, as WebCrypto signs) in DER, as authenticators send it.
 *
 * @param raw - 64-byte signature.
 */
function derSignature(raw: Uint8Array) {
  const integer = (bytes: Uint8Array) => {
    let start = 0
    while (start < bytes.length - 1 && bytes[start] === 0) start++
    const trimmed = bytes.slice(start)
    // a leading 1 bit would read as negative, so it gets a zero byte before it
    return (trimmed[0] ?? 0) & 0x80 ? [0x02, trimmed.length + 1, 0, ...trimmed] : [0x02, trimmed.length, ...trimmed]
  }
  const body = [...integer(raw.slice(0, 32)), ...integer(raw.slice(32))]
  return new Uint8Array([0x30, body.length, ...body])
}

/**
 * Join byte arrays.
 *
 * @param parts - Arrays in order.
 */
const bytes = (...parts: (ArrayBuffer | Uint8Array | number[])[]) =>
  new Uint8Array(parts.flatMap((part) => [...(part instanceof ArrayBuffer ? new Uint8Array(part) : part)]))

/**
 * A device with one passkey: a P-256 key in WebCrypto that answers registration and sign-in the way a platform
 * authenticator does, so the server verifies genuine signatures with the library's own checks.
 *
 * @param signOrigin - Origin the device's browser reports, `http://localhost:3000` unless given.
 */
export async function createDevice(signOrigin = origin) {
  const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const publicKey = utils.toBase64url(await crypto.subtle.exportKey('spki', keys.publicKey))
  const id = utils.toBase64url(crypto.getRandomValues(new Uint8Array(16)).buffer)
  const rpIdHash = await utils.sha256(utils.toBuffer(new URL(signOrigin).hostname))
  const device: { id: string; counter: number; userId: string } = { id, counter: 0, userId: crypto.randomUUID() }

  const clientData = (type: string, challenge: string) => utils.toBase64url(utils.toBuffer(JSON.stringify({ type, challenge, origin: signOrigin })))
  const counterBytes = () => [(device.counter >>> 24) & 255, (device.counter >>> 16) & 255, (device.counter >>> 8) & 255, device.counter & 255]

  return Object.assign(device, {
    /**
     * Create the passkey for registration options, as `client.register` returns it.
     *
     * @param options - What `register-options` answered.
     */
    register: (options: PasskeyResponses['register-options']): RegistrationJSON => {
      device.userId = options.user.id
      // flags: user present, user verified, attested credential data; then the counter and a zero AAGUID
      const authenticatorData = bytes(rpIdHash, [0x45], counterBytes(), new Uint8Array(16), [0, 16], utils.parseBase64url(id))
      return {
        type: 'public-key',
        id,
        rawId: id,
        authenticatorAttachment: 'platform',
        clientExtensionResults: {},
        response: {
          attestationObject: utils.toBase64url(bytes([0xa0]).buffer),
          authenticatorData: utils.toBase64url(authenticatorData.buffer),
          clientDataJSON: clientData('webauthn.create', options.challenge),
          publicKey,
          publicKeyAlgorithm: -7,
          transports: ['internal'],
        },
        user: options.user,
      }
    },

    /**
     * Sign a challenge, as `client.authenticate` returns it.
     *
     * @param challenge - What `sign-in-options` answered.
     */
    sign: async (challenge: string): Promise<AuthenticationJSON> => {
      device.counter++
      const authenticatorData = bytes(rpIdHash, [0x05], counterBytes())
      const clientDataJSON = clientData('webauthn.get', challenge)
      const signed = bytes(authenticatorData, await utils.sha256(utils.parseBase64url(clientDataJSON)))
      const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.privateKey, signed))
      return {
        type: 'public-key',
        id,
        rawId: id,
        authenticatorAttachment: 'platform',
        clientExtensionResults: {},
        response: {
          authenticatorData: utils.toBase64url(authenticatorData.buffer),
          clientDataJSON,
          signature: utils.toBase64url(derSignature(raw).buffer),
          userHandle: utils.toBase64url(utils.toBuffer(device.userId)),
        },
      }
    },
  })
}

/** What the endpoint answered: the status, the body as JSON, and the cookie and `Retry-After` it set, if any. */
export type Answer = { status: number; body: Json; setCookie?: string; retryAfter?: string }

/** Where a test request goes, the page it comes from, and the headers that carry a session. */
export type PostOptions = {
  /** Endpoint URL; `http://localhost:3000/api/passkey` unless given. */
  url?: string
  /** `Origin` header, as a browser sends it from a page; none unless given. */
  pageOrigin?: string
  /** `Cookie` header; none unless given. */
  cookie?: string
  /** `Authorization` header; none unless given. */
  authorization?: string
  /** Client IP address, as the runtime reports the connection's; none unless given. */
  ip?: string
}

/**
 * Post an action to the endpoint, as the browser client does.
 *
 * @param handler - The endpoint.
 * @param body - Action to send.
 * @param options - Endpoint URL, the page's origin, and the session headers.
 */
export async function post(
  handler: ReturnType<typeof adapterFetch>,
  body: object,
  { url = `${origin}${passkeyEndpoint}`, pageOrigin, cookie, authorization, ip }: PostOptions = {},
): Promise<Answer> {
  const headers = new Headers()
  if (pageOrigin !== undefined) headers.set('Origin', pageOrigin)
  if (cookie !== undefined) headers.set('Cookie', cookie)
  if (authorization !== undefined) headers.set('Authorization', authorization)
  const response = await handler(new Request(url, { method: 'POST', headers, body: JSON.stringify(body) }), { ip })
  if (!response) throw new Error('The endpoint did not answer')
  return {
    status: response.status,
    body: schemaJson.parse(await response.json()),
    setCookie: response.headers.get('set-cookie') ?? undefined,
    retryAfter: response.headers.get('retry-after') ?? undefined,
  }
}

/**
 * A browser's cookie jar for the endpoint: posts carry the cookies it holds, and keep the ones the answers set, dropping
 * a cookie set with `Max-Age=0`.
 *
 * @param handler - The endpoint.
 */
export function createBrowser(handler: ReturnType<typeof adapterFetch>) {
  const jar = new Map<string, string>()
  return {
    jar,
    /**
     * Post an action with the jar's cookies.
     *
     * @param body - Action to send.
     * @param options - Endpoint URL and the page's origin.
     */
    send: async (body: object, options: Omit<PostOptions, 'cookie'> = {}) => {
      const cookie = jar.size > 0 ? [...jar].map(([name, value]) => `${name}=${value}`).join('; ') : undefined
      const answer = await post(handler, body, { ...options, cookie })
      const [pair = '', ...attributes] = answer.setCookie?.split(';') ?? []
      const [name, ...value] = pair.trim().split('=')
      if (answer.setCookie && name) {
        if (attributes.some((attribute) => attribute.trim() === 'Max-Age=0')) jar.delete(name)
        else jar.set(name, value.join('='))
      }
      return answer
    },
  }
}

/**
 * A server over a store in memory, its outbox, and helpers that run each step of the flows.
 *
 * @param options - Server options the test sets.
 */
export function createTestServer(options: Pick<PasskeyServerOptions, 'limiter' | 'adminKeys' | 'isAdmin'> = {}) {
  const store = storageMemory()
  const outbox = channelOutbox({ log: false })
  const server = passkeyServer({ root: store, channels: { default: outbox }, ...options })
  const endpoint = adapterFetch(server)
  // one browser, whose cookie jar keeps the session the last sign-in opened
  const { send, jar } = createBrowser(endpoint)

  /**
   * The body of a successful result, checked against the action's response schema.
   *
   * @param schema - Response schema of the action sent, from `responses`.
   * @param result - What the server answered.
   */
  const ok = <Schema extends z.ZodType>(schema: Schema, result: Answer): z.output<Schema> => {
    expect(result.status).toBe(200)
    return schema.parse(result.body)
  }

  /**
   * The error code of a refused result.
   *
   * @param result - What the server answered.
   */
  const refused = (result: Answer) => schemaPasskeyError.parse(result.body).error.code

  /** The newest code the outbox holds for an address. */
  const latestCode = (address: string) => outbox.messages(address)[0]?.code ?? ''

  /**
   * Send a code, type it, and create a passkey on a device: sign-up, or a passkey added to the account.
   *
   * @param address - Address as typed.
   * @param device - Device that creates the passkey.
   * @param extra - Name for a new account, and the passkey's label.
   */
  const createPasskey = async (
    address: string,
    device: Awaited<ReturnType<typeof createDevice>>,
    extra: { displayName?: string; label?: string } = {},
  ) => {
    ok(responses['send-code'], await send({ action: 'send-code', address }))
    const code = latestCode(passkeyAddressNormalize(address)?.value ?? address)
    const options = ok(responses['register-options'], await send({ action: 'register-options', address, code, ...extra }))
    return ok(
      responses.register,
      await send({ action: 'register', challenge: options.challenge, registration: device.register(options), label: extra.label }),
    )
  }

  /**
   * Sign in with a device's passkey.
   *
   * @param device - Device that signs.
   */
  const signIn = async (device: Awaited<ReturnType<typeof createDevice>>) => {
    const { challenge } = ok(responses['sign-in-options'], await send({ action: 'sign-in-options' }))
    return send({ action: 'sign-in', challenge, authentication: await device.sign(challenge) })
  }

  return { store, server, endpoint, jar, outbox, send, ok, refused, latestCode, createPasskey, signIn }
}

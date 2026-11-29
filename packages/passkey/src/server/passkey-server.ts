import { server, utils, type AuthenticationJSON } from '@passwordless-id/webauthn'
import { z } from 'zod'
import type { Channel } from '../channels/channel'
import { channelConsole } from '../channels/console'
import { channelIsOutbox } from '../channels/outbox'
import type { Json } from '../lib/json'
import type { Limiter, LimiterRule, LimiterVerdict } from '../limiters/limiter'
import { limiterStorage } from '../limiters/storage'
import {
  passkeyCodeLength,
  passkeyDefaultApp,
  passkeySessionCookie,
  schemaPasskeyAdminRequest,
  passkeyProtocolVersion,
  schemaPasskeyProtocol,
  schemaPasskeyRequest,
  type PasskeyAdminAction,
  type PasskeyAdminRequest,
  type PasskeyAdminRequestInput,
  type PasskeyAction,
  type PasskeyError,
  type PasskeyErrorCode,
  type PasskeyRequest,
  type PasskeyResponses,
  type PasskeySessionInfo,
} from '../protocol/actions'
import type { PasskeyAddress, PasskeyAddressKind } from '../protocol/address'
import {
  passkeyCollections,
  passkeySettingsKey,
  schemaPasskeyAccessEntry,
  schemaPasskeyAccount,
  schemaPasskeyApp,
  schemaPasskeyCredential,
  schemaPasskeyPending,
  schemaPasskeySession,
  schemaPasskeySettings,
  type PasskeyAccount,
  type PasskeyCredential,
  type PasskeyPending,
  type PasskeyStoreReference,
} from '../protocol/records'
import { StorageError, storageRecord, type StorageEngine } from '../storage/engine'
import { storageFilesystem } from '../storage/filesystem'
import { storageNamespace } from '../storage/namespace'
import { adminActionsFor, type AdminDependencies } from './admin'
import { policyAccount, policyRule, policySignup } from './policy'
import { bearerToken, PasskeyRefusal, readRecord, summarize, type Reply } from './shared'

/** Makes the engine an app's store reference names, for the namespace it gives, such as a file or a table per app. */
export type PasskeyEngineFactory = (namespace: string) => StorageEngine

export type PasskeyServerOptions = {
  /**
   * The root store: the `apps` the endpoint serves, and the default app's settings, access entries, accounts and
   * passkeys; `.data/passkey.json` unless given.
   */
  root?: StorageEngine
  /** Engine factories app records name in their `config` and `data`, such as `{ postgres: (namespace) => … }`. */
  engines?: Record<string, PasskeyEngineFactory>
  /**
   * Channels by name, that app records choose per address kind, such as `{ mail: smtp, sms: twilio }`. A kind an app
   * does not choose for goes to the channel named `default`, or to the console when there is none.
   */
  channels?: Record<string, Channel>
  /** Milliseconds a code stays valid; 10 minutes by default. */
  codeLifetime?: number
  /** Wrong codes accepted before a code is discarded; 5 by default. */
  codeAttempts?: number
  /** Milliseconds the browser has to answer a challenge; 5 minutes by default. */
  challengeLifetime?: number
  /**
   * Counts hits for the rate limits in each app's settings, such as `limiterMemory()` for a single process; by default
   * each app's data store, so every server sharing it shares the counts.
   */
  limiter?: Limiter
  /**
   * Keys that administer every app, sent as `Authorization: Bearer <key>`, such as one from a secret environment
   * variable; long random strings, since they open everything.
   */
  adminKeys?: string[]
  /**
   * Decides who administers each app instead of its `admins` setting, such as from the host's own roles; called with the
   * signed-in account and the app id. The setting is then ignored.
   */
  isAdmin?: AdminDependencies['isAdmin']
}

/** Where a request came from, as the adapter read it from the transport. */
export type PasskeyContext = {
  /** Host the request was sent to, such as `example.com` or `localhost:3000`; passkeys belong to its host name. */
  host: string
  /** The request's `Origin` header, which browsers send: checked against the app's origins. */
  origin?: string
  /** The request's `Cookie` header, which carries the app's session cookie. */
  cookie?: string
  /** The request's `Authorization` header, which carries a session token as `Bearer <token>` instead of the cookie. */
  authorization?: string
  /** The client's IP address, for the limits per IP; those limits are skipped without it. */
  ip?: string
}

/** A processed action: the HTTP status to answer with, the JSON body, and headers to send, such as the session cookie. */
export type PasskeyResult = { status: number; body: PasskeyResponses[PasskeyAction] | PasskeyError; headers: Record<string, string> }

/** What a request carries to find its session: the app, and the `Cookie` or `Authorization` header. */
export type PasskeySessionRequest = Pick<PasskeyContext, 'cookie' | 'authorization'> & {
  /** App the session belongs to; `default` unless given. */
  app?: string
}

/** The passkey server: one function from a request body to a result, for any transport to call. */
export type PasskeyServer = {
  /**
   * Processes an action. Takes the request body as parsed JSON, and never throws for a bad request: refusals come back
   * as results with a 4xx status.
   */
  process: (body: Json, context: PasskeyContext) => Promise<PasskeyResult>
  /**
   * Whether a page on another origin may call the endpoint, for a CORS preflight, which names no app: when any app lists
   * the origin, or it is on the request's own host name. Each action is then held to its own app's origins.
   */
  allowsOrigin: (origin: string, context: PasskeyContext) => Promise<boolean>
  /**
   * The signed-in account and passkey of a request, or `undefined` without a live session: for the app's own routes,
   * such as `await passkey.session({ cookie: request.headers.get('cookie') ?? undefined })`.
   */
  session: (request: PasskeySessionRequest) => Promise<PasskeySessionInfo | undefined>
  /**
   * Run an admin action from the server's own code, such as a seed script, with no key or session; the same answers as
   * the endpoint gives.
   */
  admin: (request: PasskeyAdminRequestInput) => Promise<PasskeyResult>
}

const adminActions = new Set<string>(schemaPasskeyAdminRequest.options.map((option) => option.shape.action.value))

/**
 * Whether a request is an admin action.
 *
 * @param request - Checked request.
 */
const isAdminRequest = (request: PasskeyRequest): request is PasskeyAdminRequest => adminActions.has(request.action)

/** An app as a request resolves it: where its configuration and data live, and which origins may use it. */
type ResolvedApp = {
  config: StorageEngine
  data: StorageEngine
  /** The channel that delivers codes to an address of a kind. */
  channelFor: (kind: PasskeyAddressKind) => Channel
  /** The origin check for what the browser signed, and for the request's `Origin` header. */
  allowsOrigin: (context: PasskeyContext) => (origin: string) => boolean
}

/**
 * The origin rule of an app that lists no origins: any origin on the host name the request was sent to, whatever its
 * port or scheme, since passkeys belong to a host name and a dev proxy changes the port.
 *
 * @param context - Where the request was sent.
 */
const sameHostName = ({ host }: PasskeyContext) => {
  const hostname = new URL(`http://${host}`).hostname
  return (origin: string) => URL.canParse(origin) && new URL(origin).hostname === hostname
}

/** A code or challenge as it is stored, before its expiry is set. */
type PendingFields = PasskeyPending extends infer Pending ? (Pending extends PasskeyPending ? Omit<Pending, 'expiresAt'> : never) : never

/** Refusals that count as failures against the limits: a wrong code, or a passkey that does not verify. */
const failures: readonly PasskeyErrorCode[] = ['code-invalid', 'verification-failed', 'passkey-unknown']

/**
 * Refuse a request whose limit is reached, telling the user how long to wait.
 *
 * @param verdict - What the limiter said.
 */
function enforce(verdict: LimiterVerdict) {
  if (verdict.allowed) return
  const { retryAfter } = verdict
  const wait = retryAfter > 90 ? `${Math.ceil(retryAfter / 60)} minutes` : `${retryAfter} seconds`
  throw new PasskeyRefusal(429, 'rate-limited', `Too many attempts. Try again in ${wait}.`, retryAfter)
}

/**
 * Run a library verification, turning its rejection into a refusal the browser can show.
 *
 * @param verification - Call to `server.verifyRegistration` or `server.verifyAuthentication`.
 * @param address - Account the passkey is for, when known, whose failure limit the refusal counts against.
 */
async function verify<T>(verification: () => Promise<T>, address?: string) {
  try {
    return await verification()
  } catch (error) {
    throw new PasskeyRefusal(
      400,
      'verification-failed',
      `The passkey could not be verified: ${error instanceof Error ? error.message : String(error)}`,
      undefined,
      address,
    )
  }
}

/** A session token: 32 bytes from the platform's secure random source, in base64url without the library's padding. */
const createSessionToken = () => utils.toBase64url(crypto.getRandomValues(new Uint8Array(32)).buffer).replace(/=+$/, '')

/**
 * Key a session is stored under: a hash of its token, so the store alone opens no session.
 *
 * @param token - Session token.
 */
const sessionKey = async (token: string) => utils.toBase64url(await utils.sha256(utils.toBuffer(token)))

/**
 * Read one cookie from a `Cookie` header.
 *
 * @param header - The header, if the request had one.
 * @param name - Cookie name.
 */
function readCookie(header: string | undefined, name: string) {
  for (const part of header?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) return value.join('=')
  }
  return undefined
}

/**
 * The `Set-Cookie` value that stores a session token, or clears it when the token is `null`. HttpOnly, so page scripts
 * never read it, `SameSite=Lax`, and `Secure` everywhere but a local host, which browsers serve over plain HTTP.
 *
 * @param app - App id, which names the cookie.
 * @param context - Where the request was sent.
 * @param token - Token to store, or `null` to clear it.
 * @param expiresAt - When the session ends at the latest.
 */
function sessionCookie(app: string, { host }: PasskeyContext, token: string | null, expiresAt?: Date) {
  const hostname = new URL(`http://${host || 'localhost'}`).hostname
  const local = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
  const maxAge = token === null || !expiresAt ? 0 : Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000))
  return `${passkeySessionCookie(app)}=${token ?? ''}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${local ? '' : '; Secure'}`
}

/** A one-time code of {@link passkeyCodeLength} digits, from the platform's secure random source. */
function createCode() {
  const [random = 0] = crypto.getRandomValues(new Uint32Array(1))
  return String(random % 10 ** passkeyCodeLength).padStart(passkeyCodeLength, '0')
}

/**
 * Serve passkey sign-up and sign-in for any runtime: `process` takes a request body and returns a status and a body, so
 * an adapter connects it to Bun, Node, Express, Deno or a Lambda in a few lines. An address proves itself with a
 * one-time code before a passkey is created for it; a new address signs up when the app's settings and access entries
 * let it, and an account may hold a passkey on each of its devices. Everything is kept in a storage engine, so the
 * server holds no state of its own.
 *
 * @param options - The store, the channels that deliver codes, and the limits that keep codes and challenges safe.
 */
export function passkeyServer({
  root = storageFilesystem({ path: '.data/passkey.json' }),
  engines = {},
  channels = {},
  codeLifetime = 10 * 60_000,
  codeAttempts = 5,
  challengeLifetime = 5 * 60_000,
  limiter: sharedLimiter,
  adminKeys = [],
  isAdmin,
}: PasskeyServerOptions = {}): PasskeyServer {
  // compared by hash, so the time a comparison takes says nothing about a key
  // an empty key, such as an unset environment variable, opens nothing
  const adminKeyHashes = Promise.all(adminKeys.filter(Boolean).map(sessionKey))
  const hasAdminKey = async ({ authorization }: PasskeyContext) => {
    const bearer = bearerToken(authorization)
    return bearer !== undefined && (await adminKeyHashes).includes(await sessionKey(bearer))
  }
  const fallbackChannel = channels.default ?? channelConsole()

  /**
   * The channel an app's record chooses for a kind of address, by its registered name.
   *
   * @param id - App id.
   * @param chosen - Channel names by kind, from the app's record.
   */
  const channelsFor =
    (id: string, chosen: Partial<Record<PasskeyAddressKind, string>> = {}) =>
    (kind: PasskeyAddressKind) => {
      const name = chosen[kind]
      if (name === undefined) return fallbackChannel
      const channel = channels[name]
      if (!channel) throw new Error(`App ${id} sends ${kind} codes through the channel ${name}, which the server does not register.`)
      return channel
    }
  // one engine per reference, made the first time an app names it
  const madeEngines = new Map<string, StorageEngine>()

  /**
   * The engine a store reference names, or the app's part of the root store when it names none: the default app keeps
   * its records at the root, any other app under its id.
   *
   * @param id - App id.
   * @param reference - Store reference from the app's record.
   */
  const engineFor = (id: string, reference: PasskeyStoreReference | undefined) => {
    if (!reference) return id === passkeyDefaultApp ? root : storageNamespace(root, id)
    const key = `${reference.engine}:${reference.namespace}`
    const made = madeEngines.get(key)
    if (made) return made
    const factory = engines[reference.engine]
    if (!factory) throw new Error(`App ${id} names the engine ${reference.engine}, which the server does not register.`)
    const engine = factory(reference.namespace)
    madeEngines.set(key, engine)
    return engine
  }

  /**
   * Find the app a request names: its record in the root store, read on every request so edits apply at once, or the
   * default app, which needs no record.
   *
   * @param id - App id from the request.
   */
  const resolveApp = async (id: string): Promise<ResolvedApp | undefined> => {
    const record = await root.get(passkeyCollections.apps, id)
    if (!record) return id === passkeyDefaultApp ? { config: root, data: root, channelFor: channelsFor(id), allowsOrigin: sameHostName } : undefined
    const { origins, config, data, channels: chosen } = readRecord(schemaPasskeyApp, record)
    return {
      config: engineFor(id, config),
      data: engineFor(id, data),
      channelFor: channelsFor(id, chosen),
      allowsOrigin: origins.length === 0 ? sameHostName : () => (origin) => origins.includes(origin),
    }
  }

  /**
   * The action handlers of one app, over its stores and origins.
   *
   * @param app - The resolved app.
   */
  const actionsFor = ({ config, data, channelFor, allowsOrigin }: ResolvedApp) => {
    const settings = async () => schemaPasskeySettings.parse((await config.get(passkeyCollections.settings, passkeySettingsKey)) ?? {})
    const limiter = sharedLimiter ?? limiterStorage(data)
    const accessRule = async (address: PasskeyAddress) =>
      policyRule(
        (await config.list(passkeyCollections.access)).map(({ record }) => readRecord(schemaPasskeyAccessEntry, record)),
        address,
      )
    const account = async (address: string) => {
      const record = await data.get(passkeyCollections.accounts, address)
      return record && readRecord(schemaPasskeyAccount, record)
    }

    /**
     * Keep a code or challenge until it is answered, replacing what its key held.
     *
     * @param key - Key under `pending`.
     * @param pending - The code or challenge, without its expiry.
     * @param lifetime - Milliseconds it stays valid.
     */
    const putPending = async (key: string, pending: PendingFields, lifetime: number) => {
      const expiresAt = new Date(Date.now() + lifetime)
      await data.delete(passkeyCollections.pending, key)
      await data.create(passkeyCollections.pending, key, storageRecord({ ...pending, expiresAt: expiresAt.toISOString() }))
      return expiresAt
    }

    /**
     * Take a code or challenge, so it answers once; an expired one counts as missing.
     *
     * @param key - Key under `pending`.
     */
    const takePending = async (key: string) => {
      const record = await data.delete(passkeyCollections.pending, key)
      const pending = record && readRecord(schemaPasskeyPending, record)
      return pending && Date.parse(pending.expiresAt) > Date.now() ? pending : undefined
    }

    const challengeExpired = () => new PasskeyRefusal(400, 'challenge-expired', 'This request expired. Start again.')

    /**
     * Open a session for a sign-in, set its cookie, and give its token when the request asked for it. The session the
     * browser's cookie held ends, since the new cookie replaces it.
     *
     * @param app - App id.
     * @param owner - Account signed in.
     * @param credential - Passkey that signed in.
     * @param context - Where the request was sent.
     * @param wantsToken - Whether the answer carries the token.
     * @param reply - Headers of the answer.
     */
    const openSession = async (
      app: string,
      owner: PasskeyAccount,
      credential: PasskeyCredential,
      context: PasskeyContext,
      wantsToken: boolean | undefined,
      reply: Reply,
    ) => {
      const { lifetimeHours } = (await settings()).session
      const replaced = readCookie(context.cookie, passkeySessionCookie(app))
      if (replaced) await data.delete(passkeyCollections.sessions, await sessionKey(replaced))
      const token = createSessionToken()
      const now = new Date()
      const expiresAt = new Date(now.getTime() + lifetimeHours * 3_600_000)
      await data.create(
        passkeyCollections.sessions,
        await sessionKey(token),
        storageRecord({
          address: owner.address,
          credentialId: credential.id,
          createdAt: now.toISOString(),
          lastSeenAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
        }),
      )
      reply.headers['Set-Cookie'] = sessionCookie(app, context, token, expiresAt)
      return { expiresAt: expiresAt.toISOString(), token: wantsToken ? token : undefined }
    }

    /**
     * The live session a request carries, by its bearer token or the app's cookie. A session past its end or its idle
     * limit, or whose account or passkey can no longer sign in, is deleted, and its cookie cleared when a reply is given.
     * A live one is marked as used, at most every hour.
     *
     * @param app - App id.
     * @param context - The request's headers.
     * @param reply - Headers of the answer, to clear a dead session's cookie.
     */
    const resolveSession = async (app: string, context: PasskeyContext, reply?: Reply) => {
      const bearer = bearerToken(context.authorization)
      const token = bearer ?? readCookie(context.cookie, passkeySessionCookie(app))
      if (!token) return undefined
      const key = await sessionKey(token)
      const record = await data.get(passkeyCollections.sessions, key)
      const end = async () => {
        if (record) await data.delete(passkeyCollections.sessions, key)
        if (reply && bearer === undefined) reply.headers['Set-Cookie'] = sessionCookie(app, context, null)
        return undefined
      }
      if (!record) return end()
      const session = readRecord(schemaPasskeySession, record)
      const { idleHours } = (await settings()).session
      const now = Date.now()
      const idle = idleHours * 3_600_000
      if (Date.parse(session.expiresAt) <= now || Date.parse(session.lastSeenAt) + idle <= now) return end()
      const [owner, credentialRecord] = await Promise.all([account(session.address), data.get(passkeyCollections.credentials, session.credentialId)])
      const credential = credentialRecord && readRecord(schemaPasskeyCredential, credentialRecord)
      if (!owner || !credential || credential.address !== owner.address) return end()
      if (!policyAccount(owner, await accessRule({ value: owner.address, kind: owner.kind }))) return end()
      if (now - Date.parse(session.lastSeenAt) > Math.min(3_600_000, idle / 10)) {
        // a session deleted meanwhile stays deleted
        await data.update(passkeyCollections.sessions, key, { lastSeenAt: new Date(now).toISOString() }).catch(() => undefined)
      }
      return { key, session, owner, credential }
    }

    /**
     * The request's live session, or a refusal asking to sign in.
     *
     * @param app - App id.
     * @param context - The request's headers.
     * @param reply - Headers of the answer.
     */
    const requireSession = async (app: string, context: PasskeyContext, reply: Reply) => {
      const found = await resolveSession(app, context, reply)
      if (!found) throw new PasskeyRefusal(401, 'session-required', 'Sign in first.')
      return found
    }

    /**
     * One of an account's passkeys, or a refusal when the account has no such passkey.
     *
     * @param owner - Account signed in.
     * @param id - Credential id.
     */
    const ownPasskey = async (owner: PasskeyAccount, id: string) => {
      const record = await data.get(passkeyCollections.credentials, id)
      const credential = record && readRecord(schemaPasskeyCredential, record)
      if (!credential || credential.address !== owner.address) throw new PasskeyRefusal(404, 'passkey-unknown', 'This account has no such passkey.')
      return credential
    }

    /**
     * End sessions: delete each of the given records.
     *
     * @param where - Fields the sessions share, such as `{ address }` or `{ credentialId }`.
     */
    const endSessions = async (where: { address: string } | { credentialId: string }) => {
      const sessions = await data.list(passkeyCollections.sessions, where)
      await Promise.all(sessions.map(({ key }) => data.delete(passkeyCollections.sessions, key)))
      return sessions.length
    }

    /**
     * The origin check `server.verify…` applies to what the browser signed.
     *
     * @param context - Where the request was sent.
     */
    const expectedOrigin = (context: PasskeyContext) => allowsOrigin(context)

    /**
     * Verify a signed challenge and record the sign-in: the passkey must be known, its account allowed, its user handle
     * the account's, and its counter moved on from the one stored, which only one of two simultaneous sign-ins can do.
     *
     * @param challenge - Challenge the device signed.
     * @param authentication - What the device returned.
     * @param context - Where the request was sent.
     */
    const verifySignIn = async (challenge: string, authentication: AuthenticationJSON, context: PasskeyContext) => {
      if ((await takePending(`sign-in:${challenge}`))?.type !== 'sign-in') throw challengeExpired()
      const record = await data.get(passkeyCollections.credentials, authentication.id)
      if (!record) throw new PasskeyRefusal(404, 'passkey-unknown', 'This passkey is not registered here. Create a passkey first.')
      const credential = readRecord(schemaPasskeyCredential, record)
      const owner = await account(credential.address)
      if (!owner || !policyAccount(owner, await accessRule({ value: owner.address, kind: owner.kind }))) {
        throw new PasskeyRefusal(403, 'not-allowed', 'This account cannot sign in.')
      }
      // the user handle the device stored must be the account's: the WebAuthn user id, base64url-encoded
      const userHandle = authentication.response.userHandle
      if (userHandle !== undefined && userHandle !== utils.toBase64url(utils.toBuffer(owner.userId))) {
        throw new PasskeyRefusal(400, 'verification-failed', 'The passkey belongs to another account.', undefined, owner.address)
      }
      const { counter } = await verify(
        () =>
          server.verifyAuthentication(authentication, credential, {
            challenge,
            origin: expectedOrigin(context),
            userVerified: true,
            counter: credential.counter,
          }),
        owner.address,
      )
      try {
        const updated = await data.update(
          passkeyCollections.credentials,
          credential.id,
          { counter, lastUsedAt: new Date().toISOString() },
          { counter: credential.counter },
        )
        return { owner, credential: readRecord(schemaPasskeyCredential, updated) }
      } catch (error) {
        if (error instanceof StorageError) throw new PasskeyRefusal(409, 'conflict', 'This passkey was used at the same time elsewhere. Try again.')
        throw error
      }
    }

    /** Each action's handler, typed by the request it takes and the response it gives. */
    type Handlers = {
      [Action in Exclude<PasskeyAction, PasskeyAdminAction>]: (
        request: Extract<PasskeyRequest, { action: Action }>,
        context: PasskeyContext,
        reply: Reply,
      ) => Promise<PasskeyResponses[Action]>
    }

    const actions: Handlers = {
      info: async () => ({ signup: (await settings()).signup }),

      'send-code': async ({ app, address }) => {
        const expiresAt = new Date(Date.now() + codeLifetime)
        const [owner, rule, appSettings] = await Promise.all([account(address.value), accessRule(address), settings()])
        // the answer is the same whether or not a code is sent, so nobody learns which addresses are allowed
        if (owner ? policyAccount(owner, rule) : policySignup(appSettings, rule)) {
          const code = createCode()
          await putPending(`code:${address.value}`, { type: 'code', address: address.value, code, attempts: 0 }, codeLifetime)
          await channelFor(address.kind).send({ app, address, code, expiresAt })
        }
        return { expiresAt: expiresAt.toISOString() }
      },

      'register-options': async ({ address, code, displayName }) => {
        const key = `code:${address.value}`
        const record = await data.get(passkeyCollections.pending, key)
        const pending = record && readRecord(schemaPasskeyPending, record)
        if (!pending || pending.type !== 'code' || Date.parse(pending.expiresAt) <= Date.now()) {
          throw new PasskeyRefusal(400, 'code-expired', 'The code expired or was never sent. Ask for a new one.')
        }
        if (pending.code !== code) {
          if (pending.attempts + 1 >= codeAttempts) {
            await data.delete(passkeyCollections.pending, key)
            throw new PasskeyRefusal(400, 'code-expired', 'Too many wrong codes. Ask for a new one.')
          }
          await data
            .update(passkeyCollections.pending, key, { attempts: pending.attempts + 1 }, { attempts: pending.attempts })
            .catch(() => undefined)
          throw new PasskeyRefusal(400, 'code-invalid', 'That code is not the one we sent.')
        }
        // taken, so the code works once even when two requests carry it
        if ((await takePending(key))?.type !== 'code') {
          throw new PasskeyRefusal(400, 'code-expired', 'The code expired or was never sent. Ask for a new one.')
        }

        // the settings or the access entries may have changed since the code was sent
        const [owner, rule, appSettings] = await Promise.all([account(address.value), accessRule(address), settings()])
        const via = owner ? undefined : policySignup(appSettings, rule)
        if (owner ? !policyAccount(owner, rule) : !via) throw new PasskeyRefusal(403, 'not-allowed', 'This address cannot create a passkey here.')

        const userId = owner?.userId ?? crypto.randomUUID()
        const outcome = owner ? 'passkey-added' : 'signed-up'
        const challenge = server.randomChallenge()
        await putPending(
          `registration:${challenge}`,
          { type: 'registration', address: address.value, userId, outcome, createdVia: owner?.createdVia ?? via ?? 'signup', displayName },
          challengeLifetime,
        )
        const existing = await data.list(passkeyCollections.credentials, { address: address.value })
        return {
          challenge,
          user: { id: userId, name: address.value, displayName: owner?.displayName ?? displayName ?? address.value },
          excludeCredentials: existing.map(({ record }) => {
            const { id, transports } = readRecord(schemaPasskeyCredential, record)
            return { id, transports }
          }),
          outcome,
        }
      },

      register: async ({ app, challenge, registration, label, token }, context, reply) => {
        const pending = await takePending(`registration:${challenge}`)
        if (pending?.type !== 'registration') throw challengeExpired()
        // the client reports the user handle it registered; a different one would never sign in to this account
        if (registration.user.id !== pending.userId)
          throw new PasskeyRefusal(400, 'verification-failed', 'The passkey was created for another account.')
        const { credential, authenticator, synced } = await verify(() =>
          server.verifyRegistration(registration, { challenge, origin: expectedOrigin(context), userVerified: true }),
        )
        const createdAt = new Date().toISOString()
        const stored: PasskeyCredential = {
          ...credential,
          address: pending.address,
          label: label ?? authenticator.name,
          authenticatorName: authenticator.name,
          synced,
          counter: authenticator.counter,
          createdAt,
        }

        let owner = await account(pending.address)
        if (pending.outcome === 'signed-up') {
          const created: PasskeyAccount = {
            address: pending.address,
            kind: registration.user.name.includes('@') ? 'email' : 'phone',
            userId: pending.userId,
            displayName: pending.displayName,
            status: 'active',
            createdVia: pending.createdVia,
            createdAt,
          }
          try {
            await data.create(passkeyCollections.accounts, pending.address, storageRecord(created))
          } catch (error) {
            // another sign-up for the address finished first, under another user handle
            if (error instanceof StorageError) throw new PasskeyRefusal(409, 'conflict', 'This address signed up meanwhile. Start again.')
            throw error
          }
          owner = created
        }
        if (!owner || owner.userId !== pending.userId) throw new PasskeyRefusal(409, 'conflict', 'The account changed during sign-up. Start again.')

        try {
          await data.create(passkeyCollections.credentials, stored.id, storageRecord(stored))
        } catch (error) {
          // an account is never left without the passkey it was created for
          if (pending.outcome === 'signed-up') await data.delete(passkeyCollections.accounts, pending.address)
          if (error instanceof StorageError) throw new PasskeyRefusal(409, 'conflict', 'This passkey is already registered.')
          throw error
        }
        return {
          outcome: pending.outcome,
          passkey: summarize(owner, stored),
          session: await openSession(app, owner, stored, context, token, reply),
        }
      },

      'sign-in-options': async () => {
        const challenge = server.randomChallenge()
        await putPending(`sign-in:${challenge}`, { type: 'sign-in' }, challengeLifetime)
        return { challenge }
      },

      'sign-in': async ({ app, challenge, authentication, token }, context, reply) => {
        const { owner, credential } = await verifySignIn(challenge, authentication, context)
        return { passkey: summarize(owner, credential), session: await openSession(app, owner, credential, context, token, reply) }
      },

      session: async ({ app }, context, reply) => {
        const found = await resolveSession(app, context, reply)
        return { session: found ? { passkey: summarize(found.owner, found.credential), expiresAt: found.session.expiresAt } : null }
      },

      'sign-out': async ({ app }, context, reply) => {
        const found = await resolveSession(app, context)
        if (found) await data.delete(passkeyCollections.sessions, found.key)
        if (bearerToken(context.authorization) === undefined) reply.headers['Set-Cookie'] = sessionCookie(app, context, null)
        return {}
      },

      'sign-out-everywhere': async ({ app }, context, reply) => {
        const { owner } = await requireSession(app, context, reply)
        const ended = await endSessions({ address: owner.address })
        if (bearerToken(context.authorization) === undefined) reply.headers['Set-Cookie'] = sessionCookie(app, context, null)
        return { ended }
      },

      'update-account': async ({ app, displayName }, context, reply) => {
        const { owner, credential } = await requireSession(app, context, reply)
        // the name is merged in; clearing it stores the address, which is what an account without a name shows
        const updated = await data.update(passkeyCollections.accounts, owner.address, { displayName: displayName ?? owner.address })
        return { passkey: summarize(readRecord(schemaPasskeyAccount, updated), credential) }
      },

      passkeys: async ({ app }, context, reply) => {
        const { owner } = await requireSession(app, context, reply)
        const credentials = await data.list(passkeyCollections.credentials, { address: owner.address })
        const passkeys = credentials.map(({ record }) => summarize(owner, readRecord(schemaPasskeyCredential, record)))
        // created at the same moment, passkeys keep one order by id
        return { passkeys: passkeys.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)) }
      },

      'rename-passkey': async ({ app, id, label }, context, reply) => {
        const { owner } = await requireSession(app, context, reply)
        await ownPasskey(owner, id)
        const updated = await data.update(passkeyCollections.credentials, id, { label })
        return { passkey: summarize(owner, readRecord(schemaPasskeyCredential, updated)) }
      },

      'remove-passkey': async ({ app, id }, context, reply) => {
        const { owner, credential: signedInWith } = await requireSession(app, context, reply)
        await ownPasskey(owner, id)
        const passkeys = await data.list(passkeyCollections.credentials, { address: owner.address })
        if (passkeys.length <= 1) throw new PasskeyRefusal(409, 'last-passkey', 'An account keeps at least one passkey.')
        await data.delete(passkeyCollections.credentials, id)
        await endSessions({ credentialId: id })
        if (id === signedInWith.id && bearerToken(context.authorization) === undefined) {
          reply.headers['Set-Cookie'] = sessionCookie(app, context, null)
        }
        return {}
      },

      outbox: async ({ address }) => {
        // only an app whose channel for the address keeps its codes lets the page read them
        const channel = channelFor(address.kind)
        if (!channelIsOutbox(channel)) throw new PasskeyRefusal(404, 'outbox-disabled', 'This app has no outbox.')
        return { messages: await channel.messages(address.value) }
      },
    }

    /**
     * Run the action a request names; the switch narrows the request to that action's shape.
     *
     * @param request - Checked request.
     * @param context - Where it was sent.
     */
    const admin = adminActionsFor({ root, config, data, settings, hasAdminKey, resolveSession, endSessions, isAdmin })

    const run = (request: PasskeyRequest, context: PasskeyContext, reply: Reply): Promise<PasskeyResponses[PasskeyAction]> => {
      if (isAdminRequest(request)) return admin(request, context, reply)
      switch (request.action) {
        case 'info':
          return actions.info(request, context, reply)
        case 'send-code':
          return actions['send-code'](request, context, reply)
        case 'register-options':
          return actions['register-options'](request, context, reply)
        case 'register':
          return actions.register(request, context, reply)
        case 'sign-in-options':
          return actions['sign-in-options'](request, context, reply)
        case 'sign-in':
          return actions['sign-in'](request, context, reply)
        case 'session':
          return actions.session(request, context, reply)
        case 'sign-out':
          return actions['sign-out'](request, context, reply)
        case 'sign-out-everywhere':
          return actions['sign-out-everywhere'](request, context, reply)
        case 'update-account':
          return actions['update-account'](request, context, reply)
        case 'passkeys':
          return actions.passkeys(request, context, reply)
        case 'rename-passkey':
          return actions['rename-passkey'](request, context, reply)
        case 'remove-passkey':
          return actions['remove-passkey'](request, context, reply)
        case 'outbox':
          return actions.outbox(request, context, reply)
      }
    }

    /**
     * Run an action within the app's rate limits: every request counts against its IP address, a code against its
     * address, and a wrong code or a passkey that fails to verify against both, which then refuse further attempts.
     *
     * @param request - Checked request.
     * @param context - Where it was sent.
     * @param reply - Headers of the answer.
     */
    const limited = async (request: PasskeyRequest, context: PasskeyContext, reply: Reply) => {
      const { limits } = await settings()
      // a limiter shared by several apps keeps their counts apart
      const key = (name: string) => `${request.app}/${name}`
      const address = 'address' in request ? request.address.value : undefined
      const failureKeys = (failedAddress = address) =>
        [
          context.ip === undefined ? undefined : ([key(`failures-ip:${context.ip}`), limits.failuresPerIp] as const),
          failedAddress === undefined ? undefined : ([key(`failures-address:${failedAddress}`), limits.failuresPerAddress] as const),
        ].filter((entry): entry is readonly [string, LimiterRule] => entry !== undefined)

      if (context.ip !== undefined) enforce(await limiter.hit(key(`requests-ip:${context.ip}`), limits.requestsPerIp))
      if (request.action === 'register-options' || request.action === 'register' || request.action === 'sign-in') {
        for (const [name, rule] of failureKeys()) enforce(await limiter.peek(name, rule))
      }
      if (request.action === 'send-code') enforce(await limiter.hit(key(`codes-address:${request.address.value}`), limits.codesPerAddress))
      try {
        return await run(request, context, reply)
      } catch (error) {
        if (error instanceof PasskeyRefusal && failures.includes(error.code)) {
          for (const [name, rule] of failureKeys(error.failedAddress ?? address)) await limiter.hit(name, rule)
        }
        throw error
      }
    }

    return { run: limited, resolveSession, admin }
  }

  return {
    process: async (body, context) => {
      const reply: Reply = { headers: {} }
      const refuse = (status: number, code: PasskeyErrorCode, message: string, retryAfter?: number): PasskeyResult => ({
        status,
        body: { error: { code, message, retryAfter } },
        headers: retryAfter === undefined ? reply.headers : { ...reply.headers, 'Retry-After': String(retryAfter) },
      })
      // the protocol first, so a request from another version is refused as that, not as whatever its fields became
      const protocol = schemaPasskeyProtocol.safeParse(body).data?.protocol ?? passkeyProtocolVersion
      if (protocol !== passkeyProtocolVersion)
        return refuse(
          400,
          'protocol-mismatch',
          `This page speaks passkey protocol ${protocol}, and the server ${passkeyProtocolVersion}. Reload the page.`,
        )
      const parsed = schemaPasskeyRequest.safeParse(body)
      if (!parsed.success) return refuse(400, 'invalid-request', z.prettifyError(parsed.error))
      try {
        const app = await resolveApp(parsed.data.app)
        if (!app) return refuse(404, 'unknown-app', `No app is named ${parsed.data.app}.`)
        if (context.origin !== undefined && !app.allowsOrigin(context)(context.origin)) {
          return refuse(403, 'origin-not-allowed', `This app does not accept requests from ${context.origin}.`)
        }
        return { status: 200, body: await actionsFor(app).run(parsed.data, context, reply), headers: reply.headers }
      } catch (error) {
        if (error instanceof PasskeyRefusal) return refuse(error.status, error.code, error.message, error.retryAfter)
        console.error(error)
        return refuse(500, 'server-error', 'The passkey server failed. See its log.')
      }
    },

    allowsOrigin: async (origin, context) => {
      if (sameHostName(context)(origin)) return true
      const apps = await root.list(passkeyCollections.apps)
      return apps.some(({ record }) => schemaPasskeyApp.safeParse(record).data?.origins.includes(origin))
    },

    session: async ({ app: id = passkeyDefaultApp, cookie, authorization }) => {
      const app = await resolveApp(id)
      const found = app && (await actionsFor(app).resolveSession(id, { host: '', cookie, authorization }))
      return found && { passkey: summarize(found.owner, found.credential), expiresAt: found.session.expiresAt }
    },

    admin: async (body) => {
      const parsed = schemaPasskeyAdminRequest.safeParse(body)
      if (!parsed.success) return { status: 400, body: { error: { code: 'invalid-request', message: z.prettifyError(parsed.error) } }, headers: {} }
      const app = await resolveApp(parsed.data.app)
      if (!app) return { status: 404, body: { error: { code: 'unknown-app', message: `No app is named ${parsed.data.app}.` } }, headers: {} }
      try {
        return { status: 200, body: await actionsFor(app).admin(parsed.data, { host: '' }, { headers: {} }, true), headers: {} }
      } catch (error) {
        if (error instanceof PasskeyRefusal)
          return { status: error.status, body: { error: { code: error.code, message: error.message } }, headers: {} }
        throw error
      }
    },
  }
}

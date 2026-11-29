import { client, utils } from '@passwordless-id/webauthn'
import type { z } from 'zod'
import {
  passkeyDefaultApp,
  passkeyEndpoint,
  passkeyProtocolVersion,
  schemaPasskeyError,
  schemaPasskeyResponses as responses,
  type PasskeyAdminAction,
  type PasskeyErrorCode,
  type PasskeyRequestInput,
} from '../protocol/actions'
import type { PasskeySummary } from '../protocol/records'
import { schemaJson } from './json'
import type { PasskeyLabels } from './passkey-labels'

export type PasskeyClientOptions = {
  /** Where the passkey endpoint answers; `/api/passkey` unless given, and another origin when its CORS allows it. */
  endpoint?: string
  /** App the actions are for; `default` unless given. */
  app?: string
  /**
   * Where to keep the session token, for a client whose requests carry no cookie: a page on another site, or a native
   * app. Sign-ins then ask for the token and every request sends it as a bearer token; the cookie is used otherwise.
   */
  tokenStore?: {
    get: () => string | undefined
    set: (token: string | undefined) => void
  }
}

/** An action the server refused, with its code for code that reacts to it, and a message written for the user. */
export class PasskeyClientError extends Error {
  /**
   * @param code - Why the server refused.
   * @param message - The server's explanation, in English.
   * @param retryAfter - Seconds until a `rate-limited` request may be sent again.
   */
  constructor(
    readonly code: PasskeyErrorCode,
    message: string,
    readonly retryAfter?: number,
  ) {
    super(message)
    this.name = 'PasskeyClientError'
  }
}

/** A request for an action, as the client writes it, without the app it fills in. */
export type PasskeyActionRequest = PasskeyRequestInput extends infer Request
  ? Request extends PasskeyRequestInput
    ? Omit<Request, 'app'>
    : never
  : never

/** The fields an admin action takes, besides its name. */
export type PasskeyAdminFields<Action extends PasskeyAdminAction> = Omit<Extract<PasskeyActionRequest, { action: Action }>, 'action'>

/**
 * Explain why a passkey request stopped, in words a user can act on: a server refusal by its code, and the browser's own
 * errors, in the labels given.
 *
 * @param error - What the browser, the library or the server threw; the library throws plain strings for malformed credentials.
 * @param errors - The words for each failure.
 */
export function passkeyErrorMessage(error: Error | DOMException | string, errors: PasskeyLabels['errors']) {
  if (typeof error === 'string') return error
  if (error instanceof PasskeyClientError) return error.code === 'rate-limited' ? errors['rate-limited'](error.retryAfter) : errors[error.code]
  if (error.name === 'NotAllowedError') return errors.cancelled
  if (error.name === 'InvalidStateError') return errors.exists
  if (error.name === 'SecurityError') return errors.insecure
  return error.message
}

/**
 * Talk to the passkey endpoint from the browser: every action goes to one URL, tagged with the app, so the page never
 * knows which storage or channels serve it. Each method returns what the server answered, checked against the
 * protocol's schema, and throws `PasskeyClientError` when the server refused.
 *
 * @param options - Endpoint and app.
 */
export function passkeyClient({ endpoint = passkeyEndpoint, app = passkeyDefaultApp, tokenStore }: PasskeyClientOptions = {}) {
  /**
   * Send one action and check the answer.
   *
   * @param request - The action and its fields.
   * @param schema - What a successful answer must be.
   */
  const call = async <Schema extends z.ZodType>(request: PasskeyActionRequest, schema: Schema): Promise<z.output<Schema>> => {
    const token = tokenStore?.get()
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify({ app, protocol: passkeyProtocolVersion, ...request }),
      // the session cookie goes along to an endpoint on another origin of the site, which CORS lets through
      credentials: 'include',
    })
    const body = schemaJson.safeParse(await response.json().catch(() => null))
    if (response.ok && body.success) return schema.parse(body.data)
    const refusal = schemaPasskeyError.safeParse(body.data)
    if (refusal.success) throw new PasskeyClientError(refusal.data.error.code, refusal.data.error.message, refusal.data.error.retryAfter)
    throw new PasskeyClientError('server-error', `The passkey endpoint answered ${response.status}.`)
  }

  /**
   * Keep the token a sign-in returned, when the client keeps its own.
   *
   * @param answer - What the sign-in answered.
   */
  const keepToken = <Answer extends { session: { token?: string } }>(answer: Answer) => {
    if (answer.session.token) tokenStore?.set(answer.session.token)
    return answer
  }
  // a client that keeps its own token asks for it with every sign-in
  const token = tokenStore ? true : undefined

  return {
    /** Whether the app lets new addresses sign up. */
    info: () => call({ action: 'info' }, responses.info),

    /**
     * Send a one-time code to an address that may sign up or has an account; the answer is the same either way.
     *
     * @param address - Email, or phone number with its country code.
     */
    sendCode: (address: string) => call({ action: 'send-code', address }, responses['send-code']),

    /**
     * Prove the address with its code, then create a passkey on this device: the account's first, which signs it up,
     * or one more for an existing account. Passkeys the account has are excluded, so a device that holds one says so.
     *
     * @param options - Address, code, the passkey's name, and a name for a new account.
     */
    create: async ({ address, code, label, displayName }: { address: string; code: string; label?: string; displayName?: string }) => {
      const options = await call({ action: 'register-options', address, code, displayName }, responses['register-options'])
      const registration = await client.register({
        challenge: options.challenge,
        user: options.user,
        userVerification: 'required',
        // discoverable, so the device's picker can offer it without knowing the account first
        discoverable: 'required',
        // the library does not verify attestation, so the browser is spared asking the user to share device details
        attestation: false,
        customProperties: {
          excludeCredentials: options.excludeCredentials.map(({ id }) => ({ id: utils.parseBase64url(id), type: 'public-key' })),
        } satisfies Pick<PublicKeyCredentialCreationOptions, 'excludeCredentials'>,
      })
      return keepToken(await call({ action: 'register', challenge: options.challenge, registration, label, token }, responses.register))
    },

    /**
     * Sign in with a passkey, opening a session: the one given, or any of this site's passkeys the device's picker
     * offers, including one on a phone nearby.
     *
     * @param passkey - Passkey to use; leave it out to let the user pick.
     */
    signIn: async (passkey?: Pick<PasskeySummary, 'id' | 'transports'>) => {
      const { challenge } = await call({ action: 'sign-in-options' }, responses['sign-in-options'])
      const authentication = await client.authenticate({
        challenge,
        userVerification: 'required',
        allowCredentials: passkey && [{ id: passkey.id, transports: passkey.transports }],
      })
      return keepToken(await call({ action: 'sign-in', challenge, authentication, token }, responses['sign-in']))
    },

    /** The signed-in account and the passkey that signed in, or `null` when signed out. */
    session: async () => (await call({ action: 'session' }, responses.session)).session,

    /** End this session. */
    signOut: async () => {
      await call({ action: 'sign-out' }, responses['sign-out'])
      tokenStore?.set(undefined)
    },

    /** End every session of the signed-in account, on every device; answers how many ended. */
    signOutEverywhere: async () => {
      const { ended } = await call({ action: 'sign-out-everywhere' }, responses['sign-out-everywhere'])
      tokenStore?.set(undefined)
      return ended
    },

    /**
     * Change the signed-in account's name.
     *
     * @param displayName - New name, or `null` to show the address again.
     */
    updateAccount: (displayName: string | null) => call({ action: 'update-account', displayName }, responses['update-account']),

    /** The signed-in account's passkeys, oldest first. */
    passkeys: async () => (await call({ action: 'passkeys' }, responses.passkeys)).passkeys,

    /**
     * Rename one of the signed-in account's passkeys.
     *
     * @param id - Passkey id.
     * @param label - New name.
     */
    renamePasskey: async (id: string, label: string) => (await call({ action: 'rename-passkey', id, label }, responses['rename-passkey'])).passkey,

    /**
     * Remove one of the signed-in account's passkeys, ending the sessions it opened; the last one is refused.
     *
     * @param id - Passkey id.
     */
    removePasskey: async (id: string) => {
      await call({ action: 'remove-passkey', id }, responses['remove-passkey'])
    },

    /**
     * The admin actions, run as the signed-in account, which the app's `admins` setting must cover: each takes the
     * action's fields and answers what the server does, such as `admin.accountGet({ address })`.
     */
    admin: {
      settingsGet: () => call({ action: 'admin-settings-get' }, responses['admin-settings-get']),
      settingsSet: (fields: PasskeyAdminFields<'admin-settings-set'>) =>
        call({ action: 'admin-settings-set', ...fields }, responses['admin-settings-set']),
      accessList: () => call({ action: 'admin-access-list' }, responses['admin-access-list']),
      accessSet: (fields: PasskeyAdminFields<'admin-access-set'>) => call({ action: 'admin-access-set', ...fields }, responses['admin-access-set']),
      accessRemove: (fields: PasskeyAdminFields<'admin-access-remove'>) =>
        call({ action: 'admin-access-remove', ...fields }, responses['admin-access-remove']),
      accountsList: (fields: PasskeyAdminFields<'admin-accounts-list'> = {}) =>
        call({ action: 'admin-accounts-list', ...fields }, responses['admin-accounts-list']),
      accountGet: (fields: PasskeyAdminFields<'admin-account-get'>) =>
        call({ action: 'admin-account-get', ...fields }, responses['admin-account-get']),
      accountCreate: (fields: PasskeyAdminFields<'admin-account-create'>) =>
        call({ action: 'admin-account-create', ...fields }, responses['admin-account-create']),
      accountUpdate: (fields: PasskeyAdminFields<'admin-account-update'>) =>
        call({ action: 'admin-account-update', ...fields }, responses['admin-account-update']),
      accountDelete: (fields: PasskeyAdminFields<'admin-account-delete'>) =>
        call({ action: 'admin-account-delete', ...fields }, responses['admin-account-delete']),
      passkeyRemove: (fields: PasskeyAdminFields<'admin-passkey-remove'>) =>
        call({ action: 'admin-passkey-remove', ...fields }, responses['admin-passkey-remove']),
      sessionsEnd: (fields: PasskeyAdminFields<'admin-sessions-end'>) =>
        call({ action: 'admin-sessions-end', ...fields }, responses['admin-sessions-end']),
    },

    /**
     * Codes the server's outbox channel delivered to an address, newest first; development only.
     *
     * @param address - Address the codes were sent to.
     */
    readOutbox: async (address: string) => (await call({ action: 'outbox', address }, responses.outbox)).messages,
  }
}

/** The browser side of the passkey endpoint, as `passkeyClient` makes it. */
export type PasskeyClient = ReturnType<typeof passkeyClient>

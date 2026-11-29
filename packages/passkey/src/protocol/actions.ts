import type { AuthenticationJSON, CredentialDescriptor, RegistrationJSON, User } from '@passwordless-id/webauthn'
import { z } from 'zod'
import { schemaPasskeyAddress } from './address'
import { schemaJson } from '../lib/json'
import {
  schemaPasskeyAccessEntry,
  schemaPasskeyAccount,
  schemaPasskeyApp,
  schemaPasskeyBase64Url,
  schemaPasskeyName,
  schemaPasskeySessionView,
  schemaPasskeySettings,
  schemaPasskeySignup,
  schemaPasskeySummary,
  schemaPasskeyTransports,
} from './records'

/** Where the browser client sends every action unless told otherwise. */
export const passkeyEndpoint = '/api/passkey'

/** App an action is for, when the request names none. */
export const passkeyDefaultApp = 'default'

/** Length of the one-time code that proves an address. */
export const passkeyCodeLength = 6

/**
 * Name of the cookie that holds an app's session, `practic_passkey_<app>` as every storage key of the repository, so
 * apps on one endpoint never share a sign-in.
 *
 * @param app - App id.
 */
export const passkeySessionCookie = (app: string) => `practic_passkey_${encodeURIComponent(app)}`

const credentialFields = {
  id: schemaPasskeyBase64Url,
  rawId: schemaPasskeyBase64Url,
  authenticatorAttachment: z.enum(['platform', 'cross-platform']).optional(),
  clientExtensionResults: z.looseObject({}),
  type: z.literal('public-key'),
}

const schemaUser: z.ZodType<User> = z.object({ id: z.string().optional(), name: z.string(), displayName: z.string().optional() })

/** A new passkey as `client.register` returns it, checked before `server.verifyRegistration` reads it. */
export const schemaPasskeyRegistration: z.ZodType<RegistrationJSON> = z.object({
  ...credentialFields,
  response: z.object({
    attestationObject: schemaPasskeyBase64Url,
    authenticatorData: schemaPasskeyBase64Url,
    clientDataJSON: schemaPasskeyBase64Url,
    transports: schemaPasskeyTransports,
    publicKey: schemaPasskeyBase64Url,
    publicKeyAlgorithm: z.number(),
  }),
  user: schemaUser,
})

/** A signed challenge as `client.authenticate` returns it, checked before `server.verifyAuthentication` reads it. */
export const schemaPasskeyAuthentication: z.ZodType<AuthenticationJSON> = z.object({
  ...credentialFields,
  response: z.object({
    clientDataJSON: schemaPasskeyBase64Url,
    authenticatorData: schemaPasskeyBase64Url,
    signature: schemaPasskeyBase64Url,
    userHandle: schemaPasskeyBase64Url.optional(),
  }),
})

const schemaCredentialDescriptor: z.ZodType<CredentialDescriptor> = z.object({ id: schemaPasskeyBase64Url, transports: schemaPasskeyTransports })

/**
 * The version of this protocol, which `passkeyClient` sends with every request: a server speaking another refuses it
 * with `protocol-mismatch` rather than misreading it, such as a page left open across a release that changed the
 * protocol. Raised only by a change an older client or server could not follow.
 */
export const passkeyProtocolVersion = 1

/** The protocol a request names; a request naming none, such as one written by hand, is taken to speak this one. */
export const schemaPasskeyProtocol = z.object({ protocol: z.number().int().positive().optional() })

// every request names its app, the default one when it names none, and may name the protocol it speaks
const base = { app: z.string().trim().min(1).default(passkeyDefaultApp), ...schemaPasskeyProtocol.shape }

/** What the page may know about the app before anyone signs in: whether sign-up is open. */
export const schemaPasskeyActionInfo = z.object({ ...base, action: z.literal('info') })

/**
 * Sends a one-time code to an address that may sign up or already has an account. The answer is the same either way,
 * so nobody learns which addresses are allowed.
 */
export const schemaPasskeyActionSendCode = z.object({ ...base, action: z.literal('send-code'), address: schemaPasskeyAddress })

/** Trades a correct code for a registration challenge: sign-up, or a passkey added to the account. */
export const schemaPasskeyActionRegisterOptions = z.object({
  ...base,
  action: z.literal('register-options'),
  address: schemaPasskeyAddress,
  code: z.string().regex(new RegExp(`^\\d{${passkeyCodeLength}}$`), `Expected a ${passkeyCodeLength}-digit code`),
  /** Name for a new account; ignored when the account exists. */
  displayName: schemaPasskeyName.optional(),
})

/**
 * Asks for the session token in the answer as well as in the cookie, for a client that sends it back as a bearer token:
 * a page on another site, whose requests carry no cookie, or a native app.
 */
const token = z.boolean().optional()

/** Registers the passkey the device created for the challenge, and signs in with it. */
export const schemaPasskeyActionRegister = z.object({
  ...base,
  action: z.literal('register'),
  challenge: schemaPasskeyBase64Url,
  registration: schemaPasskeyRegistration,
  /** Name of the passkey, such as `Work laptop`; the provider's name when empty. */
  label: schemaPasskeyName.optional(),
  token,
})

/** A challenge to sign in with. */
export const schemaPasskeyActionSignInOptions = z.object({ ...base, action: z.literal('sign-in-options') })

/** Signs in with a challenge the device signed, opening a session. */
export const schemaPasskeyActionSignIn = z.object({
  ...base,
  action: z.literal('sign-in'),
  challenge: schemaPasskeyBase64Url,
  authentication: schemaPasskeyAuthentication,
  token,
})

/** The signed-in account and the passkey that signed in, or `null` when the request carries no live session. */
export const schemaPasskeyActionSession = z.object({ ...base, action: z.literal('session') })

/** Ends the request's session. */
export const schemaPasskeyActionSignOut = z.object({ ...base, action: z.literal('sign-out') })

/** Ends every session of the signed-in account, on every device. */
export const schemaPasskeyActionSignOutEverywhere = z.object({ ...base, action: z.literal('sign-out-everywhere') })

/** Changes the signed-in account's name. */
export const schemaPasskeyActionUpdateAccount = z.object({
  ...base,
  action: z.literal('update-account'),
  /** New name, or `null` to show the address again. */
  displayName: schemaPasskeyName.nullable(),
})

/** The signed-in account's passkeys, oldest first. */
export const schemaPasskeyActionPasskeys = z.object({ ...base, action: z.literal('passkeys') })

/** Renames one of the signed-in account's passkeys. */
export const schemaPasskeyActionRenamePasskey = z.object({
  ...base,
  action: z.literal('rename-passkey'),
  id: schemaPasskeyBase64Url,
  label: schemaPasskeyName,
})

/** Removes one of the signed-in account's passkeys, and ends the sessions it opened; an account keeps its last one. */
export const schemaPasskeyActionRemovePasskey = z.object({ ...base, action: z.literal('remove-passkey'), id: schemaPasskeyBase64Url })

/** Codes an outbox channel delivered to an address; development only. */
export const schemaPasskeyActionOutbox = z.object({ ...base, action: z.literal('outbox'), address: schemaPasskeyAddress })

// ---- admin: an admin key, or a signed-in account the app's `admins` setting covers; apps need an admin key

/** The app's settings, defaults filled in. */
export const schemaPasskeyActionAdminSettingsGet = z.object({ ...base, action: z.literal('admin-settings-get') })

/** Merges fields into the app's settings, nested objects included, and answers them whole; invalid settings are refused. */
export const schemaPasskeyActionAdminSettingsSet = z.object({
  ...base,
  action: z.literal('admin-settings-set'),
  settings: z.record(z.string(), schemaJson),
})

/** The app's allowed and denied entries. */
export const schemaPasskeyActionAdminAccessList = z.object({ ...base, action: z.literal('admin-access-list') })

/** Adds an allowed or denied entry, or changes the rule of an existing one. */
export const schemaPasskeyActionAdminAccessSet = z.object({ ...base, action: z.literal('admin-access-set'), ...schemaPasskeyAccessEntry.shape })

/** Removes an entry. */
export const schemaPasskeyActionAdminAccessRemove = z.object({
  ...base,
  action: z.literal('admin-access-remove'),
  pattern: schemaPasskeyAccessEntry.shape.pattern,
})

/** A page of accounts in address order, optionally of one status; `next` continues it. */
export const schemaPasskeyActionAdminAccountsList = z.object({
  ...base,
  action: z.literal('admin-accounts-list'),
  status: schemaPasskeyAccount.shape.status.optional(),
  limit: z.number().int().min(1).max(100).default(50),
  after: z.string().optional(),
})

/** One account, with its passkeys and sessions. */
export const schemaPasskeyActionAdminAccountGet = z.object({ ...base, action: z.literal('admin-account-get'), address: schemaPasskeyAddress })

/**
 * Creates an account ahead of its passkey, active and invited, so its address may prove itself with a code and create
 * one whatever the sign-up setting; refused when the address already has an account.
 */
export const schemaPasskeyActionAdminAccountCreate = z.object({
  ...base,
  action: z.literal('admin-account-create'),
  address: schemaPasskeyAddress,
  displayName: schemaPasskeyName.optional(),
})

/** Disables or enables an account, or changes its name; disabling ends its sessions. */
export const schemaPasskeyActionAdminAccountUpdate = z.object({
  ...base,
  action: z.literal('admin-account-update'),
  address: schemaPasskeyAddress,
  status: schemaPasskeyAccount.shape.status.optional(),
  /** New name, or `null` to show the address again. */
  displayName: schemaPasskeyName.nullable().optional(),
})

/** Deletes an account for good, with its passkeys, sessions and pending code; disable it instead to keep its data. */
export const schemaPasskeyActionAdminAccountDelete = z.object({ ...base, action: z.literal('admin-account-delete'), address: schemaPasskeyAddress })

/** Removes any passkey, even an account's last, and ends the sessions it opened. */
export const schemaPasskeyActionAdminPasskeyRemove = z.object({ ...base, action: z.literal('admin-passkey-remove'), id: schemaPasskeyBase64Url })

/** Ends one session of an account, by its id, or all of them. */
export const schemaPasskeyActionAdminSessionsEnd = z.object({
  ...base,
  action: z.literal('admin-sessions-end'),
  address: schemaPasskeyAddress,
  id: z.string().optional(),
})

/** Every app the endpoint serves, from the root store; admin keys only. */
export const schemaPasskeyActionAdminAppsList = z.object({ ...base, action: z.literal('admin-apps-list') })

/** Adds or replaces an app's record; admin keys only. */
export const schemaPasskeyActionAdminAppSet = z.object({
  ...base,
  action: z.literal('admin-app-set'),
  id: z.string().trim().min(1),
  record: schemaPasskeyApp,
})

/** Removes an app's record, leaving its stores as they are; admin keys only. */
export const schemaPasskeyActionAdminAppRemove = z.object({ ...base, action: z.literal('admin-app-remove'), id: z.string().trim().min(1) })

/** Every admin request, told apart by its `action`. */
export const schemaPasskeyAdminRequest = z.discriminatedUnion('action', [
  schemaPasskeyActionAdminSettingsGet,
  schemaPasskeyActionAdminSettingsSet,
  schemaPasskeyActionAdminAccessList,
  schemaPasskeyActionAdminAccessSet,
  schemaPasskeyActionAdminAccessRemove,
  schemaPasskeyActionAdminAccountsList,
  schemaPasskeyActionAdminAccountGet,
  schemaPasskeyActionAdminAccountCreate,
  schemaPasskeyActionAdminAccountUpdate,
  schemaPasskeyActionAdminAccountDelete,
  schemaPasskeyActionAdminPasskeyRemove,
  schemaPasskeyActionAdminSessionsEnd,
  schemaPasskeyActionAdminAppsList,
  schemaPasskeyActionAdminAppSet,
  schemaPasskeyActionAdminAppRemove,
])
export type PasskeyAdminRequest = z.infer<typeof schemaPasskeyAdminRequest>
/** An admin request as the caller writes it, before its address is normalised and its app defaulted. */
export type PasskeyAdminRequestInput = z.input<typeof schemaPasskeyAdminRequest>
export type PasskeyAdminAction = PasskeyAdminRequest['action']

/** Any request the endpoint accepts, told apart by its `action`. */
export const schemaPasskeyRequest = z.discriminatedUnion('action', [
  schemaPasskeyActionInfo,
  schemaPasskeyActionSendCode,
  schemaPasskeyActionRegisterOptions,
  schemaPasskeyActionRegister,
  schemaPasskeyActionSignInOptions,
  schemaPasskeyActionSignIn,
  schemaPasskeyActionSession,
  schemaPasskeyActionSignOut,
  schemaPasskeyActionSignOutEverywhere,
  schemaPasskeyActionUpdateAccount,
  schemaPasskeyActionPasskeys,
  schemaPasskeyActionRenamePasskey,
  schemaPasskeyActionRemovePasskey,
  schemaPasskeyActionOutbox,
  ...schemaPasskeyAdminRequest.options,
])
export type PasskeyRequest = z.infer<typeof schemaPasskeyRequest>
/** A request as the client writes it, before its address is normalised and its app defaulted. */
export type PasskeyRequestInput = z.input<typeof schemaPasskeyRequest>
export type PasskeyAction = PasskeyRequest['action']

const isoTime = z.iso.datetime()

/** The session a sign-in opened: when it ends at the latest, and its token when the request asked for it. */
const schemaSessionOpened = z.object({ expiresAt: isoTime, token: z.string().optional() })

/** What a successful action answers, by action. */
export const schemaPasskeyResponses = {
  info: z.object({ signup: schemaPasskeySignup }),
  'send-code': z.object({ expiresAt: isoTime }),
  'register-options': z.object({
    challenge: schemaPasskeyBase64Url,
    user: z.object({ id: z.string(), name: z.string(), displayName: z.string() }),
    /** Passkeys the account already has, so a device that holds one is not asked for another. */
    excludeCredentials: z.array(schemaCredentialDescriptor),
    outcome: z.enum(['signed-up', 'passkey-added']),
  }),
  register: z.object({ outcome: z.enum(['signed-up', 'passkey-added']), passkey: schemaPasskeySummary, session: schemaSessionOpened }),
  'sign-in-options': z.object({ challenge: schemaPasskeyBase64Url }),
  'sign-in': z.object({ passkey: schemaPasskeySummary, session: schemaSessionOpened }),
  session: z.object({ session: z.object({ passkey: schemaPasskeySummary, expiresAt: isoTime }).nullable() }),
  'sign-out': z.object({}),
  'sign-out-everywhere': z.object({ ended: z.number().int().nonnegative() }),
  'update-account': z.object({ passkey: schemaPasskeySummary }),
  passkeys: z.object({ passkeys: z.array(schemaPasskeySummary) }),
  'rename-passkey': z.object({ passkey: schemaPasskeySummary }),
  'remove-passkey': z.object({}),
  // `adminsByHost`: the server's `isAdmin` decides who administers, so the `admins` setting is ignored
  'admin-settings-get': z.object({ settings: schemaPasskeySettings, adminsByHost: z.boolean() }),
  'admin-settings-set': z.object({ settings: schemaPasskeySettings, adminsByHost: z.boolean() }),
  'admin-access-list': z.object({ entries: z.array(schemaPasskeyAccessEntry) }),
  'admin-access-set': z.object({ entry: schemaPasskeyAccessEntry }),
  'admin-access-remove': z.object({}),
  'admin-accounts-list': z.object({ accounts: z.array(schemaPasskeyAccount), next: z.string().optional() }),
  'admin-account-get': z.object({
    account: schemaPasskeyAccount,
    passkeys: z.array(schemaPasskeySummary),
    sessions: z.array(schemaPasskeySessionView),
  }),
  'admin-account-create': z.object({ account: schemaPasskeyAccount }),
  'admin-account-update': z.object({ account: schemaPasskeyAccount }),
  'admin-account-delete': z.object({ passkeys: z.number().int().nonnegative(), sessions: z.number().int().nonnegative() }),
  'admin-passkey-remove': z.object({}),
  'admin-sessions-end': z.object({ ended: z.number().int().nonnegative() }),
  'admin-apps-list': z.object({ apps: z.array(schemaPasskeyApp.extend({ id: z.string() })) }),
  'admin-app-set': z.object({ id: z.string(), record: schemaPasskeyApp }),
  'admin-app-remove': z.object({}),
  outbox: z.object({
    messages: z.array(z.object({ address: z.string(), code: z.string(), sentAt: isoTime, expiresAt: isoTime })),
  }),
} satisfies Record<PasskeyAction, z.ZodType>

/** What each action answers when it succeeds. */
export type PasskeyResponses = { [Action in PasskeyAction]: z.infer<(typeof schemaPasskeyResponses)[Action]> }

/** Why an action was refused, for code that reacts to it; the message is written for the user. */
export const schemaPasskeyErrorCode = z.enum([
  'invalid-request',
  'unknown-app',
  'origin-not-allowed',
  'code-invalid',
  'code-expired',
  'not-allowed',
  'challenge-expired',
  'verification-failed',
  'passkey-unknown',
  'account-unknown',
  'conflict',
  'session-required',
  'last-passkey',
  'rate-limited',
  'outbox-disabled',
  'protocol-mismatch',
  'server-error',
])
export type PasskeyErrorCode = z.infer<typeof schemaPasskeyErrorCode>

/** What a refused action answers. */
export const schemaPasskeyError = z.object({
  error: z.object({
    code: schemaPasskeyErrorCode,
    message: z.string(),
    /** Seconds until a `rate-limited` request may be sent again. */
    retryAfter: z.number().int().positive().optional(),
  }),
})
export type PasskeyError = z.infer<typeof schemaPasskeyError>

/** A code an outbox channel delivered. */
export type PasskeyOutboxMessage = PasskeyResponses['outbox']['messages'][number]

/** A signed-in session as the server reads it from a request. */
export type PasskeySessionInfo = NonNullable<PasskeyResponses['session']['session']>

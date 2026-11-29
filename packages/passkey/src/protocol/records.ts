import type { AuthenticatorInfo, CredentialInfo, ExtendedAuthenticatorTransport, NamedAlgo, RegistrationInfo } from '@passwordless-id/webauthn'
import { z } from 'zod'
import type { LimiterRule } from '../limiters/limiter'
import type { PasskeyAddressKind } from './address'

/** Collections the server keeps: in the root store, in an app's config store, and in its data store. */
export const passkeyCollections = {
  /** Root store: the apps the endpoint serves, by id. */
  apps: 'apps',
  /** Config store: the app's `settings` record. */
  settings: 'settings',
  /** Config store: allowed and denied addresses, domains and numbers, by pattern. */
  access: 'access',
  /** Data store: accounts, by address. */
  accounts: 'accounts',
  /** Data store: passkeys, by credential id. */
  credentials: 'credentials',
  /** Data store: one-time codes and challenges waiting for their answer. */
  pending: 'pending',
  /** Data store: signed-in sessions, by a hash of their token. */
  sessions: 'sessions',
} as const

/** Key of an app's settings record in its config store. */
export const passkeySettingsKey = 'app'

const transports = ['ble', 'hybrid', 'internal', 'nfc', 'usb', 'smart-card'] as const satisfies readonly ExtendedAuthenticatorTransport[]

/**
 * Narrow a transport a browser reported to the ones WebAuthn defines.
 *
 * @param value - Transport name, which newer browsers may extend.
 */
const isTransport = (value: string): value is ExtendedAuthenticatorTransport => transports.some((transport) => transport === value)

// the library's `utils.toBase64url` keeps the `=` padding, so the encodings it sends may end with it
export const schemaPasskeyBase64Url = z.string().regex(/^[A-Za-z0-9_-]+={0,2}$/, 'Expected base64url text')

// transports only hint how to reach an authenticator, so one a browser adds later is dropped rather than refused
export const schemaPasskeyTransports = z.array(z.string()).transform((list) => list.filter(isTransport))

const schemaAlgorithm: z.ZodType<NamedAlgo> = z.enum(['RS256', 'EdDSA', 'ES256'])
const schemaAddressKind: z.ZodType<PasskeyAddressKind> = z.enum(['email', 'phone'])
const isoTime = z.iso.datetime()
/** A name people choose, such as a display name or a passkey's label. */
export const schemaPasskeyName = z.string().trim().min(1).max(60)

/** An origin, such as `https://example.com` or `http://localhost:3000`: scheme, host and port, nothing after. */
export const schemaPasskeyOrigin = z.string().refine((value) => URL.canParse(value) && new URL(value).origin === value, {
  message: 'Expected an origin, such as https://example.com',
})

/** A store an app uses: an engine factory registered with the server by name, and the namespace it is made for. */
export const schemaPasskeyStoreReference = z.object({ engine: z.string().min(1), namespace: z.string().min(1) })
export type PasskeyStoreReference = z.infer<typeof schemaPasskeyStoreReference>

/**
 * An app the endpoint serves, in the root store under `apps/<id>`; edited as data, so an app is added, moved to another
 * store, or given another origin without a redeploy. A store left out lives in the root store, under the app's id.
 */
export const schemaPasskeyApp = z.object({
  /** Origins the app's pages run on; any origin on the request's host name when empty. */
  origins: z.array(schemaPasskeyOrigin).default([]),
  /** Where the app's settings and access entries live. */
  config: schemaPasskeyStoreReference.optional(),
  /** Where the app's accounts, passkeys, codes and challenges live. */
  data: schemaPasskeyStoreReference.optional(),
  /** Channels by the name the server registers them under, per address kind; the `default` channel for a kind left out. */
  channels: z.object({ email: z.string().min(1).optional(), phone: z.string().min(1).optional() }).default({}),
})
export type PasskeyApp = z.infer<typeof schemaPasskeyApp>

/** Who may create an account: anyone not denied, only allowed addresses and domains, or nobody. */
export const schemaPasskeySignup = z.enum(['open', 'invited', 'closed'])
export type PasskeySignup = z.infer<typeof schemaPasskeySignup>

/** A rate limit: at most `limit` hits per key within `windowSeconds`. */
export const schemaPasskeyLimit: z.ZodType<LimiterRule> = z.object({ limit: z.number().int().positive(), windowSeconds: z.number().positive() })

/**
 * The rate limits an app keeps. A refused request answers `rate-limited` with the seconds to wait, and limits on an
 * address apply whether or not it has an account, so they reveal nothing.
 */
export const schemaPasskeyLimits = z
  .object({
    /** Codes sent to one address; 3 every 10 minutes. */
    codesPerAddress: schemaPasskeyLimit.default({ limit: 3, windowSeconds: 600 }),
    /** Requests from one IP address, whatever the action; 120 a minute. */
    requestsPerIp: schemaPasskeyLimit.default({ limit: 120, windowSeconds: 60 }),
    /** Wrong codes and passkeys that fail to verify, for one address; 10 every 15 minutes. */
    failuresPerAddress: schemaPasskeyLimit.default({ limit: 10, windowSeconds: 900 }),
    /** Wrong codes and passkeys that fail to verify, from one IP address; 30 every 15 minutes. */
    failuresPerIp: schemaPasskeyLimit.default({ limit: 30, windowSeconds: 900 }),
  })
  .prefault({})
export type PasskeyLimits = z.infer<typeof schemaPasskeyLimits>

/** An app's settings, in its config store under `settings/app`; edited as data, so changes need no redeploy. */
export const schemaPasskeySettings = z.object({
  /** Who may create an account; `open` unless set. */
  signup: schemaPasskeySignup.default('open'),
  /** How long a sign-in lasts: at most `lifetimeHours` (15 days), and `idleHours` (3 days) after it was last used. */
  session: z.object({ lifetimeHours: z.number().positive().default(360), idleHours: z.number().positive().default(72) }).prefault({}),
  /** Rate limits per address and per IP address. */
  limits: schemaPasskeyLimits,
  /**
   * Who administers the app while signed in, in the patterns of access entries: an exact address, `@company.com`, or
   * `@*.company.com`. Admin keys, given to the server, administer every app without signing in.
   */
  admins: z.array(z.string().trim().toLowerCase().min(2)).default([]),
})
export type PasskeySettings = z.infer<typeof schemaPasskeySettings>

/**
 * An allowed or denied entry in an app's config store, under `access/<pattern>`. The pattern is an exact address
 * (`ana@company.com`, `+5511999998888`), an email domain (`@company.com`), or the subdomains of one (`@*.company.com`).
 * A denied entry always wins; an allowed one lets an address sign up while sign-up is `invited`.
 */
export const schemaPasskeyAccessEntry = z.object({
  pattern: z.string().trim().toLowerCase().min(2),
  rule: z.enum(['allowed', 'denied']),
})
export type PasskeyAccessEntry = z.infer<typeof schemaPasskeyAccessEntry>

/** An account, in the data store under `accounts/<address>`. */
export const schemaPasskeyAccount = z.object({
  address: z.string(),
  kind: schemaAddressKind,
  /** WebAuthn user handle, the same for every passkey of the account, so a device replaces rather than duplicates it. */
  userId: z.string(),
  /** Name shown for the account; its address when unset. */
  displayName: schemaPasskeyName.optional(),
  /** A disabled account can neither sign in nor add passkeys. */
  status: z.enum(['active', 'disabled']),
  /** Whether the account signed up while sign-up was open, or was let in by an allowed entry or created by an admin. */
  createdVia: z.enum(['signup', 'invited']),
  createdAt: isoTime,
})
export type PasskeyAccount = z.infer<typeof schemaPasskeyAccount>

/** A passkey, in the data store under `credentials/<credential id>`: what verifying it needs, and its summary. */
export const schemaPasskeyCredential = z.object({
  id: schemaPasskeyBase64Url,
  publicKey: schemaPasskeyBase64Url,
  algorithm: schemaAlgorithm,
  transports: schemaPasskeyTransports,
  /** Account the passkey belongs to. */
  address: z.string(),
  /** Name the user gave the passkey, such as `Work laptop`, or the provider's name when none was given. */
  label: z.string(),
  /** Passkey provider, such as `iCloud Keychain`, from the authenticator's AAGUID. */
  authenticatorName: z.string(),
  /** Whether the passkey syncs across the user's devices. */
  synced: z.boolean(),
  /** Signature counter last seen, which a cloned authenticator would repeat. */
  counter: z.number().int().nonnegative(),
  createdAt: isoTime,
  lastUsedAt: isoTime.optional(),
}) satisfies z.ZodType<Omit<CredentialInfo, 'transports'> & { counter: AuthenticatorInfo['counter']; synced: RegistrationInfo['synced'] }>
export type PasskeyCredential = z.infer<typeof schemaPasskeyCredential>

/** What the browser may know about a passkey and its account; the public key and its counter stay on the server. */
export const schemaPasskeySummary = z.object({
  id: schemaPasskeyBase64Url,
  transports: schemaPasskeyTransports,
  address: z.string(),
  kind: schemaAddressKind,
  /** The account's name, or its address when it has none. */
  displayName: z.string(),
  label: z.string(),
  authenticatorName: z.string(),
  synced: z.boolean(),
  createdAt: isoTime,
  lastUsedAt: isoTime.optional(),
})
export type PasskeySummary = z.infer<typeof schemaPasskeySummary>

/**
 * A one-time code or a challenge waiting for its answer, in the data store under `pending/<type>:<id>`, taken once and
 * refused after `expiresAt`.
 */
export const schemaPasskeyPending = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('code'),
    address: z.string(),
    code: z.string(),
    /** Wrong codes typed so far. */
    attempts: z.number().int().nonnegative(),
    expiresAt: isoTime,
  }),
  z.object({
    type: z.literal('registration'),
    address: z.string(),
    userId: z.string(),
    /** Whether the passkey creates the account, or joins an existing one. */
    outcome: z.enum(['signed-up', 'passkey-added']),
    createdVia: z.enum(['signup', 'invited']),
    displayName: schemaPasskeyName.optional(),
    expiresAt: isoTime,
  }),
  z.object({
    type: z.literal('sign-in'),
    expiresAt: isoTime,
  }),
])
export type PasskeyPending = z.infer<typeof schemaPasskeyPending>

/**
 * A signed-in session, in the data store under `sessions/<hash of its token>`: the token itself is only ever in the
 * browser's cookie or the client's hands, so a copy of the store opens no session.
 */
export const schemaPasskeySession = z.object({
  /** Account signed in. */
  address: z.string(),
  /** Passkey that signed in; removing it ends the session. */
  credentialId: schemaPasskeyBase64Url,
  createdAt: isoTime,
  /** Last time the session was used, which its idle limit counts from. */
  lastSeenAt: isoTime,
  /** When the session ends however much it is used. */
  expiresAt: isoTime,
})
export type PasskeySession = z.infer<typeof schemaPasskeySession>

/** A session as an admin sees it: its key, which identifies it without being its token, and its record. */
export const schemaPasskeySessionView = schemaPasskeySession.omit({ address: true }).extend({ id: z.string() })
export type PasskeySessionView = z.infer<typeof schemaPasskeySessionView>

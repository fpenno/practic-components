// the admin actions: an app's settings, access entries, accounts, passkeys and sessions, and the apps themselves
import { z } from 'zod'
import type { Json } from '../lib/json'
import type { PasskeyAdminAction, PasskeyAdminRequest, PasskeyResponses } from '../protocol/actions'
import {
  passkeyCollections,
  passkeySettingsKey,
  schemaPasskeyAccessEntry,
  schemaPasskeyAccount,
  schemaPasskeyApp,
  schemaPasskeyCredential,
  schemaPasskeySession,
  schemaPasskeySettings,
  type PasskeyAccount,
  type PasskeySettings,
} from '../protocol/records'
import { StorageError, storageRecord, type StorageEngine, type StorageRecord } from '../storage/engine'
import type { PasskeyContext } from './passkey-server'
import { policyMatches } from './policy'
import { PasskeyRefusal, readRecord, summarize, type Reply } from './shared'

/** What the admin actions need from the server: the stores, the settings, and how sessions are read and ended. */
export type AdminDependencies = {
  /** The root store, where the apps are kept. */
  root: StorageEngine
  /** The app's config store. */
  config: StorageEngine
  /** The app's data store. */
  data: StorageEngine
  /** The app's settings, defaults filled in. */
  settings: () => Promise<PasskeySettings>
  /** Whether the request carries one of the server's admin keys. */
  hasAdminKey: (context: PasskeyContext) => Promise<boolean>
  /** The request's live session and its account. */
  resolveSession: (app: string, context: PasskeyContext, reply: Reply) => Promise<{ owner: PasskeyAccount } | undefined>
  /** Ends the sessions matching the fields given, answering how many. */
  endSessions: (where: { address: string } | { credentialId: string }) => Promise<number>
  /**
   * Whether a signed-in account administers an app, decided by the host, such as from its own roles; the app's `admins`
   * setting decides when not given.
   */
  isAdmin?: (account: PasskeyAccount, app: string) => boolean | Promise<boolean>
}

/** A JSON object, as settings are stored and merged. */
type JsonObject = { [field: string]: Json }

/**
 * Whether a JSON value is an object, not an array or `null`.
 *
 * @param value - Value tested.
 */
const isJsonObject = (value: Json | undefined): value is JsonObject => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Merge changes into stored settings: nested objects merge field by field, `null` removes a field so it takes its
 * default again, and anything else replaces what was there.
 *
 * @param base - Settings as stored.
 * @param changes - Fields to change.
 */
function mergeSettings(base: JsonObject, changes: JsonObject): JsonObject {
  const merged = { ...base }
  for (const [field, value] of Object.entries(changes)) {
    const current = merged[field]
    if (value === null) delete merged[field]
    else merged[field] = isJsonObject(current) && isJsonObject(value) ? mergeSettings(current, value) : value
  }
  return merged
}

/**
 * Store a record under a key, creating it or replacing every field it had.
 *
 * @param engine - The store.
 * @param collection - Collection of the record.
 * @param key - Key of the record.
 * @param record - The whole record.
 */
async function replace(engine: StorageEngine, collection: string, key: string, record: StorageRecord) {
  await engine.delete(collection, key)
  try {
    await engine.create(collection, key, record)
  } catch (error) {
    // another write created it meanwhile; this one is the latest
    if (!(error instanceof StorageError)) throw error
    await engine.delete(collection, key)
    await engine.create(collection, key, record)
  }
}

/**
 * The admin actions of one app. Each is allowed to a request carrying one of the server's admin keys, or signed in to
 * an account the host's `isAdmin` accepts, or, without it, that the app's `admins` setting covers; the apps themselves
 * only to admin keys, since they span every app.
 *
 * @param dependencies - The stores, the settings, and the sessions.
 */
export function adminActionsFor({ root, config, data, settings, hasAdminKey, resolveSession, endSessions, isAdmin }: AdminDependencies) {
  /**
   * Refuse a request that may not administer the app.
   *
   * @param app - App id.
   * @param context - The request's headers.
   * @param reply - Headers of the answer.
   * @param keyOnly - Whether only an admin key may.
   */
  const authorize = async (app: string, context: PasskeyContext, reply: Reply, keyOnly: boolean) => {
    if (await hasAdminKey(context)) return
    if (keyOnly) throw new PasskeyRefusal(403, 'not-allowed', 'Only an admin key manages apps.')
    const found = await resolveSession(app, context, reply)
    if (!found) throw new PasskeyRefusal(401, 'session-required', 'Sign in first.')
    const allowed = isAdmin
      ? await isAdmin(found.owner, app)
      : (await settings()).admins.some((pattern) => policyMatches(pattern, { value: found.owner.address, kind: found.owner.kind }))
    if (!allowed) {
      throw new PasskeyRefusal(403, 'not-allowed', 'This account does not administer this app.')
    }
  }

  /**
   * An account, or a refusal when there is none.
   *
   * @param address - Normalised address.
   */
  const existingAccount = async (address: string) => {
    const record = await data.get(passkeyCollections.accounts, address)
    if (!record) throw new PasskeyRefusal(404, 'account-unknown', `No account is registered for ${address}.`)
    return readRecord(schemaPasskeyAccount, record)
  }

  /** Each admin action's handler, typed by the request it takes and the response it gives. */
  type Handlers = {
    [Action in PasskeyAdminAction]: (request: Extract<PasskeyAdminRequest, { action: Action }>) => Promise<PasskeyResponses[Action]>
  }

  const actions: Handlers = {
    'admin-settings-get': async () => ({ settings: await settings(), adminsByHost: isAdmin !== undefined }),

    'admin-settings-set': async ({ settings: changes }) => {
      const stored = await config.get(passkeyCollections.settings, passkeySettingsKey)
      const merged = mergeSettings(stored ?? {}, changes)
      const parsed = schemaPasskeySettings.safeParse(merged)
      if (!parsed.success) throw new PasskeyRefusal(400, 'invalid-request', z.prettifyError(parsed.error))
      await replace(config, passkeyCollections.settings, passkeySettingsKey, storageRecord(parsed.data))
      return { settings: parsed.data, adminsByHost: isAdmin !== undefined }
    },

    'admin-access-list': async () => ({
      entries: (await config.list(passkeyCollections.access)).map(({ record }) => readRecord(schemaPasskeyAccessEntry, record)),
    }),

    'admin-access-set': async ({ pattern, rule }) => {
      const entry = { pattern, rule }
      await replace(config, passkeyCollections.access, pattern, storageRecord(entry))
      return { entry }
    },

    'admin-access-remove': async ({ pattern }) => {
      await config.delete(passkeyCollections.access, pattern)
      return {}
    },

    'admin-accounts-list': async ({ status, limit, after }) => {
      // one more than the page, to tell whether another follows
      const entries = await data.list(passkeyCollections.accounts, status && { status }, { limit: limit + 1, after })
      const page = entries.slice(0, limit)
      return {
        accounts: page.map(({ record }) => readRecord(schemaPasskeyAccount, record)),
        next: entries.length > limit ? page.at(-1)?.key : undefined,
      }
    },

    'admin-account-get': async ({ address }) => {
      const account = await existingAccount(address.value)
      const [credentials, sessions] = await Promise.all([
        data.list(passkeyCollections.credentials, { address: account.address }),
        data.list(passkeyCollections.sessions, { address: account.address }),
      ])
      return {
        account,
        passkeys: credentials.map(({ record }) => summarize(account, readRecord(schemaPasskeyCredential, record))),
        sessions: sessions.map(({ key, record }) => {
          const { credentialId, createdAt, lastSeenAt, expiresAt } = readRecord(schemaPasskeySession, record)
          return { id: key, credentialId, createdAt, lastSeenAt, expiresAt }
        }),
      }
    },

    'admin-account-create': async ({ address, displayName }) => {
      const account: PasskeyAccount = {
        address: address.value,
        kind: address.kind,
        userId: crypto.randomUUID(),
        displayName,
        status: 'active',
        createdVia: 'invited',
        createdAt: new Date().toISOString(),
      }
      try {
        await data.create(passkeyCollections.accounts, account.address, storageRecord(account))
      } catch (error) {
        if (error instanceof StorageError) throw new PasskeyRefusal(409, 'conflict', `An account is already registered for ${account.address}.`)
        throw error
      }
      return { account }
    },

    'admin-account-update': async ({ address, status, displayName }) => {
      const account = await existingAccount(address.value)
      const changes = storageRecord({ status, displayName: displayName === null ? account.address : displayName })
      const updated = Object.keys(changes).length > 0 ? await data.update(passkeyCollections.accounts, account.address, changes) : undefined
      // a disabled account signs in nowhere, so its sessions end at once rather than at their next use
      if (status === 'disabled') await endSessions({ address: account.address })
      return { account: updated ? readRecord(schemaPasskeyAccount, updated) : account }
    },

    'admin-account-delete': async ({ address }) => {
      const account = await existingAccount(address.value)
      const credentials = await data.list(passkeyCollections.credentials, { address: account.address })
      await Promise.all(credentials.map(({ key }) => data.delete(passkeyCollections.credentials, key)))
      const sessions = await endSessions({ address: account.address })
      await data.delete(passkeyCollections.pending, `code:${account.address}`)
      await data.delete(passkeyCollections.accounts, account.address)
      return { passkeys: credentials.length, sessions }
    },

    'admin-passkey-remove': async ({ id }) => {
      if (!(await data.delete(passkeyCollections.credentials, id))) throw new PasskeyRefusal(404, 'passkey-unknown', 'No passkey has this id.')
      await endSessions({ credentialId: id })
      return {}
    },

    'admin-sessions-end': async ({ address, id }) => {
      if (id === undefined) return { ended: await endSessions({ address: address.value }) }
      const record = await data.get(passkeyCollections.sessions, id)
      if (!record || readRecord(schemaPasskeySession, record).address !== address.value) return { ended: 0 }
      return { ended: (await data.delete(passkeyCollections.sessions, id)) ? 1 : 0 }
    },

    'admin-apps-list': async () => ({
      apps: (await root.list(passkeyCollections.apps)).map(({ key, record }) => ({ id: key, ...readRecord(schemaPasskeyApp, record) })),
    }),

    'admin-app-set': async ({ id, record }) => {
      await replace(root, passkeyCollections.apps, id, storageRecord(record))
      return { id, record }
    },

    'admin-app-remove': async ({ id }) => {
      await root.delete(passkeyCollections.apps, id)
      return {}
    },
  }

  /**
   * Run an admin action once the request is allowed to; the switch narrows the request to that action's shape.
   *
   * @param request - Checked request.
   * @param context - The request's headers.
   * @param reply - Headers of the answer.
   * @param trusted - Whether the server's own code called it, as `passkey.admin` does, needing no key or session.
   */
  return async (
    request: PasskeyAdminRequest,
    context: PasskeyContext,
    reply: Reply,
    trusted = false,
  ): Promise<PasskeyResponses[PasskeyAdminAction]> => {
    const appsOnly = request.action === 'admin-apps-list' || request.action === 'admin-app-set' || request.action === 'admin-app-remove'
    if (!trusted) await authorize(request.app, context, reply, appsOnly)
    switch (request.action) {
      case 'admin-settings-get':
        return actions['admin-settings-get'](request)
      case 'admin-settings-set':
        return actions['admin-settings-set'](request)
      case 'admin-access-list':
        return actions['admin-access-list'](request)
      case 'admin-access-set':
        return actions['admin-access-set'](request)
      case 'admin-access-remove':
        return actions['admin-access-remove'](request)
      case 'admin-accounts-list':
        return actions['admin-accounts-list'](request)
      case 'admin-account-get':
        return actions['admin-account-get'](request)
      case 'admin-account-create':
        return actions['admin-account-create'](request)
      case 'admin-account-update':
        return actions['admin-account-update'](request)
      case 'admin-account-delete':
        return actions['admin-account-delete'](request)
      case 'admin-passkey-remove':
        return actions['admin-passkey-remove'](request)
      case 'admin-sessions-end':
        return actions['admin-sessions-end'](request)
      case 'admin-apps-list':
        return actions['admin-apps-list'](request)
      case 'admin-app-set':
        return actions['admin-app-set'](request)
      case 'admin-app-remove':
        return actions['admin-app-remove'](request)
    }
  }
}

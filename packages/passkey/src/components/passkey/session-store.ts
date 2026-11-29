import type { PasskeyClient } from '@/lib/passkey-client'
import type { PasskeySessionInfo } from '@/protocol/actions'

/** The session as the page knows it: still being asked for, signed out, or signed in. */
export type PasskeySessionState = { status: 'loading' } | { status: 'signed-out' } | { status: 'signed-in'; session: PasskeySessionInfo }

/** One client's session, shared by every component and hook that uses the client. */
export type PasskeySessionStore = {
  get: () => PasskeySessionState
  subscribe: (listener: () => void) => () => void
  set: (state: PasskeySessionState) => void
  /** Ask the server for the session, once per store; later calls do nothing. */
  load: () => void
  /** Ask the server for the session again. */
  refresh: () => Promise<void>
}

const stores = new WeakMap<PasskeyClient, PasskeySessionStore>()

/**
 * The session store of a client, made the first time it is asked for: signing in, creating a passkey and signing out
 * through any component update it, so every part of the page shows the same account.
 *
 * @param client - The endpoint and app.
 */
export function passkeySessionStore(client: PasskeyClient): PasskeySessionStore {
  const existing = stores.get(client)
  if (existing) return existing
  let state: PasskeySessionState = { status: 'loading' }
  let loaded = false
  const listeners = new Set<() => void>()
  const set = (next: PasskeySessionState) => {
    state = next
    listeners.forEach((listener) => listener())
  }
  const refresh = async () => {
    const session = await client.session()
    set(session ? { status: 'signed-in', session } : { status: 'signed-out' })
  }
  const store: PasskeySessionStore = {
    get: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    set,
    load: () => {
      if (loaded) return
      loaded = true
      // an unreachable server reads as signed out; signing in shows why
      refresh().catch(() => set({ status: 'signed-out' }))
    },
    refresh,
  }
  stores.set(client, store)
  return store
}

import type { PasskeyClient } from '@/lib/passkey-client'
import type { PasskeyLabelsInput } from '@/lib/passkey-labels'
import { passkeyLabelsResolve } from '@/lib/passkey-labels-resolve'
import { useEffect, useSyncExternalStore } from 'react'
import { passkeySessionStore } from './session-store'
import { passkeyDefaultClient, usePasskeyAction } from './use-passkey-action'

export type { PasskeySessionState } from './session-store'

/**
 * The signed-in account, as the server's session says, shared by every component using the same client; it is asked
 * for once, so a reload keeps the user signed in.
 *
 * @param options - Hook options.
 * @param options.client - The endpoint and app; the default app at `/api/passkey` unless given.
 * @param options.labels - Texts that replace its English ones, from `errors`.
 */
export function usePasskeySession({
  client = passkeyDefaultClient,
  labels: given,
}: {
  client?: PasskeyClient
  labels?: PasskeyLabelsInput<'errors'>
} = {}) {
  const labels = passkeyLabelsResolve(given)
  const store = passkeySessionStore(client)
  const state = useSyncExternalStore(store.subscribe, store.get, store.get)
  const { pending, error, run } = usePasskeyAction(labels.errors, client)

  useEffect(() => store.load(), [store])

  return {
    state,
    labels,
    /** The session, or `null` while loading or signed out. */
    session: state.status === 'signed-in' ? state.session : null,
    pending,
    error,
    /** Ask the server for the session again. */
    refresh: () => run(store.refresh),
    /** End this session. */
    signOut: () =>
      run(async () => {
        await client.signOut()
        store.set({ status: 'signed-out' })
      }),
    /** End every session of the account, on every device. */
    signOutEverywhere: () =>
      run(async () => {
        await client.signOutEverywhere()
        store.set({ status: 'signed-out' })
      }),
  }
}

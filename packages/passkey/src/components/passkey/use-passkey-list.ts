import type { PasskeyClient } from '@/lib/passkey-client'
import type { PasskeyLabelsInput } from '@/lib/passkey-labels'
import { passkeyLabelsResolve } from '@/lib/passkey-labels-resolve'
import type { PasskeySummary } from '@/protocol/records'
import { useEffect, useState } from 'react'
import { deviceForget, deviceRemember } from './device-passkeys'
import { passkeySessionStore } from './session-store'
import { passkeyDefaultClient, usePasskeyAction } from './use-passkey-action'
import { usePasskeySession } from './use-passkey-session'

export type UsePasskeyListOptions = {
  /** The endpoint and app; the default app at `/api/passkey` unless given. */
  client?: PasskeyClient
  /** Texts that replace its English ones, from `list` and `errors`. */
  labels?: PasskeyLabelsInput<'list' | 'errors'>
}

/**
 * The signed-in account's passkeys, for a list of any design: read when the session starts, renamed and removed
 * through it. Removing the passkey that signed in ends this session too.
 *
 * @param options - Hook options.
 */
export function usePasskeyList({ client = passkeyDefaultClient, labels: given }: UsePasskeyListOptions = {}) {
  const labels = passkeyLabelsResolve(given)
  const { session } = usePasskeySession({ client })
  const [passkeys, setPasskeys] = useState<PasskeySummary[]>([])
  const { pending, pendingFor, error, run } = usePasskeyAction(labels.errors, client)
  const signedInWith = session?.passkey.id

  useEffect(() => {
    if (!signedInWith) return
    let active = true
    client
      .passkeys()
      .then((list) => {
        if (active) setPasskeys(list)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [client, signedInWith])

  return {
    /** The texts given. */
    labels,
    /** The account's passkeys, oldest first; empty while signed out. */
    passkeys: signedInWith ? passkeys : [],
    /** Id of the passkey that signed in. */
    signedInWith,
    pending,
    /**
     * Whether a passkey's rename or removal is running, so its button shows it.
     *
     * @param id - Passkey id.
     * @param change - Which change.
     */
    pendingFor: (id: string, change: 'rename' | 'remove') => pendingFor(`${change}:${id}`),
    error,
    /**
     * Rename a passkey.
     *
     * @param id - Passkey id.
     * @param label - New name.
     */
    rename: (id: string, label: string) =>
      run(async () => {
        const renamed = await client.renamePasskey(id, label)
        deviceRemember(renamed)
        setPasskeys((list) => list.map((passkey) => (passkey.id === id ? renamed : passkey)))
        if (session && id === session.passkey.id) passkeySessionStore(client).set({ status: 'signed-in', session: { ...session, passkey: renamed } })
      }, `rename:${id}`),
    /**
     * Remove a passkey; the server keeps an account's last one.
     *
     * @param id - Passkey id.
     */
    remove: (id: string) =>
      run(async () => {
        await client.removePasskey(id)
        deviceForget(id)
        setPasskeys((list) => list.filter((passkey) => passkey.id !== id))
        if (id === signedInWith) passkeySessionStore(client).set({ status: 'signed-out' })
      }, `remove:${id}`),
  }
}

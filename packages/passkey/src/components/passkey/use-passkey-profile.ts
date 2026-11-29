import type { PasskeyClient } from '@/lib/passkey-client'
import type { PasskeyLabelsInput } from '@/lib/passkey-labels'
import { passkeyLabelsResolve } from '@/lib/passkey-labels-resolve'
import type { PasskeySummary } from '@/protocol/records'
import { deviceRemember } from './device-passkeys'
import { passkeySessionStore } from './session-store'
import { passkeyDefaultClient, usePasskeyAction } from './use-passkey-action'
import { usePasskeySession } from './use-passkey-session'

export type UsePasskeyProfileOptions = {
  /** The endpoint and app; the default app at `/api/passkey` unless given. */
  client?: PasskeyClient
  /** Texts that replace its English ones, from `profile` and `errors`. */
  labels?: PasskeyLabelsInput<'profile' | 'errors'>
  /** Called once the server saved the change, with the passkey and its account's new name. */
  onUpdated?: (passkey: PasskeySummary) => void
}

/**
 * The signed-in account's name, for a form of any design: the session's passkey, and saving a new name through it.
 *
 * @param options - The client, and what to call once saved.
 */
export function usePasskeyProfile({ client = passkeyDefaultClient, labels: given, onUpdated }: UsePasskeyProfileOptions = {}) {
  const labels = passkeyLabelsResolve(given)
  const { session } = usePasskeySession({ client })
  const { pending, error, run } = usePasskeyAction(labels.errors, client)

  return {
    /** The texts given. */
    labels,
    /** The passkey that signed in, with its account, or `null` while signed out. */
    passkey: session?.passkey ?? null,
    pending,
    error,
    /**
     * Save the account's name.
     *
     * @param displayName - New name, or `null` to show the address again.
     */
    save: (displayName: string | null) =>
      run(async () => {
        const { passkey } = await client.updateAccount(displayName)
        deviceRemember(passkey)
        if (session) passkeySessionStore(client).set({ status: 'signed-in', session: { ...session, passkey } })
        onUpdated?.(passkey)
      }),
  }
}

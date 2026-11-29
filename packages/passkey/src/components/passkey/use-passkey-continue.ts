import type { PasskeyClient } from '@/lib/passkey-client'
import type { PasskeyLabelsInput } from '@/lib/passkey-labels'
import { passkeyLabelsResolve } from '@/lib/passkey-labels-resolve'
import type { PasskeySummary } from '@/protocol/records'
import { usePersistedState } from '@practic/persist'
import { deviceForget, devicePasskeys, deviceRemember, type DevicePasskey } from './device-passkeys'
import { passkeyDefaultClient, usePasskeyAction, type PasskeyActionOptions } from './use-passkey-action'
import { passkeySessionStore } from './session-store'

export type UsePasskeyContinueOptions = PasskeyActionOptions & {
  /** The endpoint and app; the default app at `/api/passkey` unless given. */
  client?: PasskeyClient
  /** Texts that replace its English ones, from `continue` and `errors`. */
  labels?: PasskeyLabelsInput<'continue' | 'errors'>
  /** Called once the server has verified the passkey, with the account it signed in to. */
  onSignedIn?: (passkey: PasskeySummary) => void
}

/**
 * When a passkey was last used, or created when it never was.
 *
 * @param passkey - Passkey listed.
 */
const lastActivity = ({ lastUsedAt, createdAt }: DevicePasskey) => lastUsedAt ?? createdAt

/**
 * Signing in with a passkey, for a section of any design. Browsers cannot list the passkeys a device holds, so it gives
 * the passkeys used in this browser, most recent first; signing in without one lets the device's own picker choose,
 * including a passkey on a phone nearby.
 *
 * @param options - The client, what to call once signed in or when it fails, and whether the caller keeps it busy.
 */
export function usePasskeyContinue({ client = passkeyDefaultClient, labels: given, onSignedIn, onError, busy }: UsePasskeyContinueOptions = {}) {
  const labels = passkeyLabelsResolve(given)
  const { value: stored } = usePersistedState(devicePasskeys)
  const { pending, pendingFor, error, run } = usePasskeyAction(labels.errors, undefined, { onError, busy })

  return {
    /** The texts shown: those given, over the English ones. */
    labels,
    /** Passkeys used in this browser, most recent first. */
    passkeys: Object.values(stored).sort((a, b) => lastActivity(b).getTime() - lastActivity(a).getTime()),
    pending,
    /**
     * Whether a passkey's button, or the picker's, shows that signing in with it is pending.
     *
     * @param passkey - Passkey listed, or none for the button that lets the device's picker choose.
     */
    pendingFor: (passkey?: DevicePasskey) => pendingFor(passkey?.id ?? 'pick'),
    error,
    /**
     * Sign in, then remember the passkey in this browser.
     *
     * @param passkey - Passkey to use, or none to let the device's picker choose.
     */
    signIn: (passkey?: DevicePasskey) =>
      run(async () => {
        const { passkey: signedIn, session } = await client.signIn(passkey)
        deviceRemember(signedIn)
        passkeySessionStore(client).set({ status: 'signed-in', session: { passkey: signedIn, expiresAt: session.expiresAt } })
        onSignedIn?.(signedIn)
      }, passkey?.id ?? 'pick'),
    /**
     * Forget a passkey in this browser; the passkey itself stays on the device and the server.
     *
     * @param id - Passkey id.
     */
    forget: (id: string) => deviceForget(id),
  }
}

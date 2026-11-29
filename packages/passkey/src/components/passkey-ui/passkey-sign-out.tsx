import type { PasskeyClient } from '@/lib/passkey-client'
import type { PasskeyLabelsInput } from '@/lib/passkey-labels'
import { passkeyLabelsResolve } from '@/lib/passkey-labels-resolve'
import { Button } from '@practic/bui'
import { usePasskeySession } from '@/components/passkey/use-passkey-session'

export type PasskeySignOutProps = {
  /**
   * What the button shows, such as an icon; the labels' `signOut.signOut`, or `signOut.everywhere`, unless given. The
   * label stays the button's accessible name, so word it there rather than here.
   */
  children?: Button.Props['children']
  /** Whether it ends every session of the account, on every device, rather than this one. */
  everywhere?: boolean
  /** The endpoint and app; the default app at `/api/passkey` unless given. */
  client?: PasskeyClient
  /** Texts that replace its English ones, from `signOut` and `errors`. */
  labels?: PasskeyLabelsInput<'signOut' | 'errors'>
}

/**
 * A button that signs out, shown only while signed in: this session, or with `everywhere` every session of the
 * account.
 *
 * @param props - Sign-out props.
 */
export function PasskeySignOut({ children, everywhere = false, client, labels }: PasskeySignOutProps) {
  const { session, pending, signOut, signOutEverywhere } = usePasskeySession({ client, labels })
  const resolved = passkeyLabelsResolve(labels)
  if (!session) return null
  const label = everywhere ? resolved.signOut.everywhere : resolved.signOut.signOut
  return (
    <Button
      // an icon given as children has no name of its own
      aria-label={children === undefined ? undefined : label}
      disabled={pending}
      onClick={() => void (everywhere ? signOutEverywhere() : signOut())}
    >
      {children ?? label}
    </Button>
  )
}

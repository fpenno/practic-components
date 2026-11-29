import { usePasskeySession } from '@practic/passkey'
import { PasskeyContinue, PasskeyCreate, PasskeyList, PasskeyProfile, PasskeySignOut, type PasskeyCreateProps } from '@practic/passkey/ui'

import '@practic/bui/themes/barebones.css'

/**
 * The README's quick start: sign up or add a passkey with a one-time code, sign in, change the account's name, manage
 * its passkeys, and sign out, with the texts in English. The session lives in a cookie, so a reload keeps it.
 *
 * @param props - The form's options. `client`: the endpoint every part calls, `/api/passkey` unless given.
 */
export function SignIn({ client }: Pick<PasskeyCreateProps, 'client'> = {}) {
  const { session } = usePasskeySession({ client })

  return (
    <div className='grid gap-6'>
      <PasskeyCreate client={client} />
      <PasskeyContinue client={client} />
      {session ? (
        <>
          <p>
            Signed in as <strong>{session.passkey.displayName}</strong> with “{session.passkey.label}”. <PasskeySignOut client={client} />
          </p>
          <PasskeyProfile client={client} />
          <PasskeyList client={client} />
        </>
      ) : (
        <p>Signed out.</p>
      )}
    </div>
  )
}

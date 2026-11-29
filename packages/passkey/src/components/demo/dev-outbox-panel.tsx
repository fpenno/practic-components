import { deviceStorageKey, passkeyClient, type PasskeyOutboxMessage } from '@practic/passkey'
import { passkeyAddressNormalize } from '@practic/passkey/protocol'
import { usePersistedState } from '@practic/persist'
import type { PasskeyAdminRootProps } from '@practic/passkey/ui'
import { useEffect, useState } from 'react'

/** How often the outbox is read while an address is typed. */
const refreshInterval = 1500

// the client of the package's default endpoint, for a host that gives none
const defaultClient = passkeyClient()

/** What {@link DevOutboxPanel} takes: the client of the endpoint whose outbox it reads. */
export type DevOutboxPanelProps = Pick<PasskeyAdminRootProps, 'client'>

/**
 * Show the codes the dev server's outbox channel delivered to the address in the Create Passkey form, which this demo
 * uses instead of an inbox or a phone, since it has no mail or SMS service.
 *
 * @param props - The panel's options. `client`: the endpoint whose outbox is read, the package's default unless given.
 */
export function DevOutboxPanel({ client = defaultClient }: DevOutboxPanelProps) {
  // the address the Create Passkey form's field stores, which it fills in again next time
  const { value: address } = usePersistedState({ key: deviceStorageKey, attr: 'address', initialValue: '' })
  const [messages, setMessages] = useState<PasskeyOutboxMessage[]>([])
  // read only once the address is complete, as the server normalises it, so one still being typed is never sent
  const complete = passkeyAddressNormalize(address)?.value

  useEffect(() => {
    if (!complete) return
    let active = true
    const refresh = () =>
      client
        .readOutbox(complete)
        .then((next) => {
          if (active) setMessages(next)
        })
        .catch(() => {
          if (active) setMessages([])
        })
    void refresh()
    const timer = setInterval(() => void refresh(), refreshInterval)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [client, complete])

  const shown = complete ? messages : []

  return shown.length === 0 ? (
    <p className='m-0 text-sm opacity-80'>{address.trim() ? `No code sent to ${address} yet.` : 'Send a code from Create Passkey to see it here.'}</p>
  ) : (
    <ul
      aria-label='Dev outbox'
      className='m-0 grid list-none gap-1 p-0'
    >
      {shown.map(({ address: to, code, sentAt, expiresAt }) => (
        <li key={sentAt}>
          <code
            className='text-lg font-semibold'
            data-otp
          >
            {code}
          </code>{' '}
          <span className='text-sm opacity-80'>
            to {to}, sent {new Date(sentAt).toLocaleTimeString()}, expires {new Date(expiresAt).toLocaleTimeString()}
          </span>
        </li>
      ))}
    </ul>
  )
}

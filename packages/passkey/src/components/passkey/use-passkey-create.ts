import type { PasskeyClient } from '@/lib/passkey-client'
import type { PasskeyLabelsInput } from '@/lib/passkey-labels'
import { passkeyLabelsResolve } from '@/lib/passkey-labels-resolve'
import type { PasskeyResponses } from '@/protocol/actions'
import type { PasskeySignup } from '@/protocol/records'
import { useEffect, useState } from 'react'
import { deviceRemember } from './device-passkeys'
import { passkeyDefaultClient, usePasskeyAction, type PasskeyActionOptions } from './use-passkey-action'
import { passkeySessionStore } from './session-store'

/** Where a code was sent, and when it expires. */
export type PasskeyCodeSent = { address: string; expiresAt: PasskeyResponses['send-code']['expiresAt'] }

/** The buttons that start a request: sending the code, sending a new one, and confirming it. */
export type PasskeyCreateTrigger = 'send' | 'resend' | 'confirm'

/** Where creating a passkey is: asking for the address, waiting for the code, or done. */
export type PasskeyCreateStep = { name: 'address' } | ({ name: 'code' } & PasskeyCodeSent) | ({ name: 'created' } & PasskeyResponses['register'])

export type UsePasskeyCreateOptions = PasskeyActionOptions & {
  /** The endpoint and app; the default app at `/api/passkey` unless given. */
  client?: PasskeyClient
  /** Texts that replace its English ones, from `create` and `errors`. */
  labels?: PasskeyLabelsInput<'create' | 'errors'>
  /** Called after a code is sent, such as to show a dev outbox. */
  onCodeSent?: (sent: PasskeyCodeSent) => void
  /** Called once the passkey is registered: with `signed-up` when it created the account, `passkey-added` otherwise. */
  onCreated?: (created: PasskeyResponses['register']) => void
}

/**
 * The steps of creating a passkey, for a form of any design: send a code to an address, then confirm it and have the
 * device create the passkey, which signs up a new address or adds a passkey to its account, and signs in. It asks the
 * server whether sign-up is open, so the form can word itself for adding a passkey when it is not.
 *
 * @param options - The client, what to call as the steps complete or when one fails, and whether the caller keeps it busy.
 */
export function usePasskeyCreate({
  client = passkeyDefaultClient,
  labels: given,
  onCodeSent,
  onCreated,
  onError,
  busy,
}: UsePasskeyCreateOptions = {}) {
  const labels = passkeyLabelsResolve(given)
  const [step, setStep] = useState<PasskeyCreateStep>({ name: 'address' })
  const [signup, setSignup] = useState<PasskeySignup>('open')
  const { pending, pendingFor, error, run, clearError } = usePasskeyAction(labels.errors, undefined, { onError, busy })

  useEffect(() => {
    let active = true
    client
      .info()
      .then((info) => {
        if (active) setSignup(info.signup)
      })
      // an unreachable server shows when a code is asked for
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [client])

  /**
   * Send a code to an address, and move on to the code step.
   *
   * @param address - Email, or phone number with its country code.
   * @param trigger - The button that asked, which shows the request is pending.
   */
  const sendCode = (address: string, trigger: PasskeyCreateTrigger = 'send') =>
    run(async () => {
      const { expiresAt } = await client.sendCode(address)
      setStep({ name: 'code', address, expiresAt })
      onCodeSent?.({ address, expiresAt })
    }, trigger)

  /**
   * Confirm the code, and have the device create the passkey.
   *
   * @param fields - The code, the passkey's name, and a name for a new account.
   * @param fields.code - The code that was sent.
   * @param fields.label - Name of the passkey, such as `Work laptop`.
   * @param fields.displayName - Name of a new account.
   */
  const confirm = ({ code, label, displayName }: { code: string; label?: string; displayName?: string }) =>
    run(async () => {
      if (step.name !== 'code') return
      const created = await client.create({ address: step.address, code, label, displayName })
      deviceRemember(created.passkey)
      passkeySessionStore(client).set({ status: 'signed-in', session: { passkey: created.passkey, expiresAt: created.session.expiresAt } })
      setStep({ name: 'created', ...created })
      onCreated?.(created)
    }, 'confirm')

  return {
    /** The texts shown: those given, over the English ones. */
    labels,
    step,
    signup,
    pending,
    /**
     * Whether a button shows its request is pending.
     *
     * @param trigger - The button.
     */
    pendingFor: (trigger: PasskeyCreateTrigger) => pendingFor(trigger),
    error,
    sendCode,
    confirm,
    /** Send a new code to the address of the code step. */
    resend: () => (step.name === 'code' ? sendCode(step.address, 'resend') : Promise.resolve()),
    /** Back to the address step. */
    startOver: () => {
      setStep({ name: 'address' })
      clearError()
    },
  }
}

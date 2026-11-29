import { passkeyClient, PasskeyClientError, passkeyErrorMessage, type PasskeyClient } from '@/lib/passkey-client'
import type { PasskeyLabels } from '@/lib/passkey-labels'
import { useState } from 'react'
import { passkeySessionStore } from './session-store'

/** The client the components use when none is given: the default app at `/api/passkey`. */
export const passkeyDefaultClient = passkeyClient()

/** What a passkey form reports while it works, shared by every form's options. */
export type PasskeyActionOptions = {
  /** Called when a request fails, with the words the form shows below it, such as to show them in a toast too. */
  onError?: (message: string) => void
  /**
   * Keeps the form busy after a request succeeded, while the caller finishes what follows, such as navigating away: its
   * buttons stay disabled, and the one that started the request keeps its spinner.
   */
  busy?: boolean
}

/**
 * Track the request a passkey form is running: which button started it, whether one is pending, and why the last one
 * failed, in words a user can act on. A request refused for want of a session, such as one that ended elsewhere, signs
 * the page out.
 *
 * @param errors - The words for each failure.
 * @param client - The client whose session a `session-required` refusal ends on the page.
 * @param options - What to call when a request fails, and whether the caller keeps the form busy.
 */
export function usePasskeyAction(errors: PasskeyLabels['errors'], client?: PasskeyClient, { onError, busy = false }: PasskeyActionOptions = {}) {
  const [running, setRunning] = useState<string | null>(null)
  const [last, setLast] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  /**
   * Run a request, showing that it is pending and why it failed.
   *
   * @param action - The request; what it throws becomes the error shown.
   * @param trigger - What started it, such as a button's name, so that button shows it is pending.
   * @returns Why it failed, or `null` once it succeeded.
   */
  const run = async (action: () => Promise<void>, trigger = 'action') => {
    setRunning(trigger)
    setLast(trigger)
    setError(null)
    try {
      await action()
      return null
    } catch (caught) {
      const message = caught instanceof Error || typeof caught === 'string' ? passkeyErrorMessage(caught, errors) : errors.failed
      setError(message)
      onError?.(message)
      // the server holds no session for this page any more, so the page stops showing one
      if (client && caught instanceof PasskeyClientError && caught.code === 'session-required')
        passkeySessionStore(client).set({ status: 'signed-out' })
      return message
    } finally {
      setRunning(null)
    }
  }

  return {
    /** Whether a request runs, or the caller keeps the form busy after one. */
    pending: running !== null || busy,
    /**
     * Whether what started a request should show it is pending: while its request runs, and while the caller keeps the
     * form busy after it.
     *
     * @param trigger - What started it, as given to `run`.
     */
    pendingFor: (trigger: string) => running === trigger || (busy && running === null && last === trigger),
    error,
    run,
    clearError: () => setError(null),
  }
}

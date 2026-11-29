import { AlertDialog } from '@/components/base-ui/styled/alert-dialog'
import type { ButtonVariant } from '@/lib/button-variant'
import { useEffect, useRef, useState, type ReactNode } from 'react'

export type ConfirmOptions = {
  /** Question being asked, such as `Delete this graph?`. */
  title: ReactNode
  /** What the action does or what it affects. */
  description?: ReactNode
  /** Label of the button that confirms, naming the action, such as `Delete`. */
  confirmLabel?: string
  /** Role of the confirming button, such as `danger` when it deletes or ends something; a plain button unless given. */
  confirmVariant?: ButtonVariant
  /** Label of the button that backs out. */
  cancelLabel?: string
}

type ConfirmRequest = { options: ConfirmOptions; resolve: (confirmed: boolean) => void }

/**
 * Asks the user to confirm an action in the theme's alert dialog, instead of the browser's `window.confirm`, which
 * ignores the app's look and blocks the page. Call sites read like `window.confirm` but await the answer:
 *
 * ```tsx
 * const [confirm, confirmDialog] = useConfirm()
 * if (!(await confirm({ title: 'Delete this item?', confirmLabel: 'Delete', confirmVariant: 'danger' }))) return
 * // render `confirmDialog` somewhere that stays mounted while the question is open
 * ```
 *
 * @returns `confirm`, which opens the dialog and resolves to whether the user confirmed, and the dialog element to render.
 */
export function useConfirm() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null)
  // the open question, kept for unmounting: a dialog removed with its owner (such as a closing menu) answers "no"
  const pendingRef = useRef<ConfirmRequest | null>(null)

  useEffect(() => () => pendingRef.current?.resolve(false), [])

  /**
   * Open the dialog with a question.
   *
   * @param options - Question, description and button labels.
   * @returns Whether the user confirmed; dismissing or cancelling resolves to `false`.
   */
  const confirm = (options: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      pendingRef.current = { options, resolve }
      setRequest(pendingRef.current)
    })

  /**
   * Answer the open question and close the dialog.
   *
   * @param confirmed - Whether the user confirmed.
   */
  const settle = (confirmed: boolean) => {
    request?.resolve(confirmed)
    pendingRef.current = null
    setRequest(null)
  }

  const options = request?.options

  const dialog = (
    <AlertDialog.Root
      open={request !== null}
      // Escape and cancel close the dialog without confirming; a promise settles once, so a later answer is ignored
      onOpenChange={(open) => {
        if (!open) settle(false)
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Title>{options?.title}</AlertDialog.Title>
          {options?.description && <AlertDialog.Description>{options.description}</AlertDialog.Description>}
          <AlertDialog.Close>{options?.cancelLabel ?? 'Cancel'}</AlertDialog.Close>
          <AlertDialog.Close
            data-variant={options?.confirmVariant}
            onClick={() => settle(true)}
          >
            {options?.confirmLabel ?? 'Confirm'}
          </AlertDialog.Close>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )

  return [confirm, dialog] as const
}

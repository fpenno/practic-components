import { useConfirm } from '@practic/bui/app'
import { Button } from '@practic/bui'

/**
 * The README's `useConfirm` example: a delete button that asks first in the theme's alert dialog.
 */
export function DeleteFile() {
  const [confirm, confirmDialog] = useConfirm()

  /**
   * Deletes the file once the confirmation is accepted.
   */
  async function remove() {
    if (!(await confirm({ title: 'Delete this file?', confirmLabel: 'Delete', confirmVariant: 'danger' }))) return
    // …delete
  }

  return (
    <>
      {confirmDialog}
      <Button
        data-variant='danger'
        onClick={() => void remove()}
      >
        Delete
      </Button>
    </>
  )
}

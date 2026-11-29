import { Button, Toast } from '@/components/base-ui/styled'

/**
 * A button inside `ToastWidget` that shows a toast, as any part of an app under the widget can.
 */
export function SavedToastButton() {
  const toastManager = Toast.useToastManager()
  return <Button onClick={() => toastManager.add({ title: 'Saved', description: 'Your changes were saved.' })}>Show toast</Button>
}

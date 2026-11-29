import { AlertDialog } from '@/components/base-ui/styled'
import type { ButtonVariant } from '@/lib/button-variant'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `AlertDialogWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type AlertDialogWidgetOverrides = WidgetOverrides<{
  Trigger: AlertDialog.Trigger.Props
  Backdrop: AlertDialog.Backdrop.Props
  Popup: AlertDialog.Popup.Props
  Title: AlertDialog.Title.Props
  Description: AlertDialog.Description.Props
  Cancel: AlertDialog.Close.Props
  Confirm: AlertDialog.Close.Props
}>

export type AlertDialogWidgetProps = Omit<AlertDialog.Root.Props, 'children'> & {
  /** What the button that opens the dialog shows, such as `Delete item`. */
  trigger: AlertDialog.Trigger.Props['children']
  /** The question, and the dialog's accessible name, such as `Delete item?`. */
  title: AlertDialog.Title.Props['children']
  /** What confirming does, such as `This action cannot be undone.` */
  description?: AlertDialog.Description.Props['children']
  /** Called when the confirm button is pressed, before the dialog closes. */
  onConfirm?: AlertDialog.Close.Props['onClick']
  /** Role of the action asked about, worn by its trigger and its confirm button, such as `danger` for a delete. */
  variant?: ButtonVariant
  /** Wording of the buttons; `Confirm` and `Cancel` unless given. */
  labels?: { confirm?: AlertDialog.Close.Props['children']; cancel?: AlertDialog.Close.Props['children'] }
  /** Props for the trigger, the backdrop, the popup, the title, the description and the two buttons. */
  overrides?: AlertDialogWidgetOverrides
}

/**
 * Shows a button that asks for confirmation in an alert dialog before acting. The root's own props, such as `open` and
 * `onOpenChange`, pass through; any other arrangement composes the styled `AlertDialog` parts, giving the trigger and
 * the confirm button the variant as `data-variant`.
 *
 * @param props - Alert dialog props.
 */
export function AlertDialogWidget({
  trigger,
  title,
  description,
  onConfirm,
  variant,
  labels = {},
  overrides = {},
  ...rootProps
}: AlertDialogWidgetProps) {
  const { confirm = 'Confirm', cancel = 'Cancel' } = labels
  const { propsTrigger, propsBackdrop, propsPopup, propsTitle, propsDescription, propsCancel, propsConfirm } = overrides

  return (
    <AlertDialog.Root {...rootProps}>
      <AlertDialog.Trigger
        data-variant={variant}
        {...widgetOverrideNoChildren<AlertDialog.Trigger.Props>({}, propsTrigger)}
      >
        {trigger}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop {...widgetOverride<AlertDialog.Backdrop.Props>({}, propsBackdrop)} />
        <AlertDialog.Popup {...widgetOverrideNoChildren<AlertDialog.Popup.Props>({}, propsPopup)}>
          <AlertDialog.Title {...widgetOverrideNoChildren<AlertDialog.Title.Props>({}, propsTitle)}>{title}</AlertDialog.Title>
          {description !== undefined && (
            <AlertDialog.Description {...widgetOverrideNoChildren<AlertDialog.Description.Props>({}, propsDescription)}>
              {description}
            </AlertDialog.Description>
          )}
          <AlertDialog.Close {...widgetOverrideNoChildren<AlertDialog.Close.Props>({}, propsCancel)}>{cancel}</AlertDialog.Close>
          <AlertDialog.Close
            data-variant={variant}
            {...widgetOverrideNoChildren<AlertDialog.Close.Props>({ onClick: onConfirm }, propsConfirm)}
          >
            {confirm}
          </AlertDialog.Close>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

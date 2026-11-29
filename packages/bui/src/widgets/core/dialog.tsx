import { Dialog } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `DialogWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type DialogWidgetOverrides = WidgetOverrides<{
  Trigger: Dialog.Trigger.Props
  Backdrop: Dialog.Backdrop.Props
  Popup: Dialog.Popup.Props
  Title: Dialog.Title.Props
  Description: Dialog.Description.Props
  Close: Dialog.Close.Props
}>

export type DialogWidgetProps = Omit<Dialog.Root.Props, 'children'> & {
  /** What the button that opens the dialog shows, such as `Open dialog`. */
  trigger: Dialog.Trigger.Props['children']
  /** Heading of the dialog, and its accessible name. */
  title: Dialog.Title.Props['children']
  /** Text below the title. */
  description?: Dialog.Description.Props['children']
  /** Further content, between the description and the close button. */
  children?: Dialog.Popup.Props['children']
  /** Wording of the dialog; its close button says `Close` unless given. */
  labels?: { close?: Dialog.Close.Props['children'] }
  /** Props for the trigger, the backdrop, the popup, the title, the description and the close button. */
  overrides?: DialogWidgetOverrides
}

/**
 * Shows a button that opens a modal dialog. The root's own props, such as `open`, `onOpenChange` and `modal`, pass
 * through; any other arrangement composes the styled `Dialog` parts.
 *
 * @param props - Dialog props.
 */
export function DialogWidget({ trigger, title, description, children, labels = {}, overrides = {}, ...rootProps }: DialogWidgetProps) {
  const { close = 'Close' } = labels
  const { propsTrigger, propsBackdrop, propsPopup, propsTitle, propsDescription, propsClose } = overrides

  return (
    <Dialog.Root {...rootProps}>
      <Dialog.Trigger {...widgetOverrideNoChildren<Dialog.Trigger.Props>({}, propsTrigger)}>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop {...widgetOverride<Dialog.Backdrop.Props>({}, propsBackdrop)} />
        <Dialog.Popup {...widgetOverrideNoChildren<Dialog.Popup.Props>({}, propsPopup)}>
          <Dialog.Title {...widgetOverrideNoChildren<Dialog.Title.Props>({}, propsTitle)}>{title}</Dialog.Title>
          {description !== undefined && (
            <Dialog.Description {...widgetOverrideNoChildren<Dialog.Description.Props>({}, propsDescription)}>{description}</Dialog.Description>
          )}
          {children}
          <Dialog.Close {...widgetOverrideNoChildren<Dialog.Close.Props>({}, propsClose)}>{close}</Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Dialog as DialogComp } from '@base-ui/react/dialog'

export const DialogBackdropCss = (props: DialogComp.Backdrop.Props) => (
  <DialogComp.Backdrop
    {...props}
    className={cn('DialogBackdrop', props.className)}
  />
)
export const DialogCloseCss = (props: DialogComp.Close.Props) => (
  <DialogComp.Close
    {...props}
    className={cn('DialogClose', props.className)}
  />
)
export const DialogDescriptionCss = (props: DialogComp.Description.Props) => (
  <DialogComp.Description
    {...props}
    className={cn('DialogDescription', props.className)}
  />
)
export const DialogPopupCss = (props: DialogComp.Popup.Props) => (
  <DialogComp.Popup
    {...props}
    className={cn('DialogPopup', props.className)}
  />
)
export const DialogPortalCss = (props: DialogComp.Portal.Props) => (
  <DialogComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('DialogPortal', props.className)}
  />
)
export const DialogRootCss = DialogComp.Root
export const DialogViewportCss = (props: DialogComp.Viewport.Props) => (
  <DialogComp.Viewport
    {...props}
    className={cn('DialogViewport', props.className)}
  />
)
export const DialogTitleCss = (props: DialogComp.Title.Props) => (
  <DialogComp.Title
    {...props}
    className={cn('DialogTitle', props.className)}
  />
)
export const DialogTriggerCss = <Payload = unknown,>(props: DialogComp.Trigger.Props<Payload>) => (
  <DialogComp.Trigger
    {...props}
    className={cn('DialogTrigger', props.className)}
  />
)

export namespace Dialog {
  export const Backdrop = DialogBackdropCss

  export namespace Backdrop {
    export type Props = DialogComp.Backdrop.Props
    export type State = DialogComp.Backdrop.State
  }

  export const Close = DialogCloseCss

  export namespace Close {
    export type Props = DialogComp.Close.Props
    export type State = DialogComp.Close.State
  }

  export const Description = DialogDescriptionCss

  export namespace Description {
    export type Props = DialogComp.Description.Props
    export type State = DialogComp.Description.State
  }

  export const Popup = DialogPopupCss

  export namespace Popup {
    export type Props = DialogComp.Popup.Props
    export type State = DialogComp.Popup.State
  }

  export const Portal = DialogPortalCss

  export namespace Portal {
    export type State = DialogComp.Portal.State
    export type Props = DialogComp.Portal.Props
  }

  export const Root = DialogRootCss

  export namespace Root {
    export type State = DialogComp.Root.State
    export type Props<Payload = unknown> = DialogComp.Root.Props<Payload>
    export type Actions = DialogComp.Root.Actions
    export type ChangeEventReason = DialogComp.Root.ChangeEventReason
    export type ChangeEventDetails = DialogComp.Root.ChangeEventDetails
  }

  export const Viewport = DialogViewportCss

  export namespace Viewport {
    export type State = DialogComp.Viewport.State
    export type Props = DialogComp.Viewport.Props
  }

  export const Title = DialogTitleCss

  export namespace Title {
    export type Props = DialogComp.Title.Props
    export type State = DialogComp.Title.State
  }

  export const Trigger = DialogTriggerCss

  export namespace Trigger {
    export type Props<Payload = unknown> = DialogComp.Trigger.Props<Payload>
    export type State = DialogComp.Trigger.State
  }

  export const createHandle = DialogComp.createHandle
  export const Handle = DialogComp.Handle
}

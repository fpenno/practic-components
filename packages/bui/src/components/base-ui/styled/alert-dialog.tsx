import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { AlertDialog as AlertDialogComp } from '@base-ui/react/alert-dialog'

export const AlertDialogRootCss = AlertDialogComp.Root
export const AlertDialogBackdropCss = (props: AlertDialogComp.Backdrop.Props) => (
  <AlertDialogComp.Backdrop
    {...props}
    className={cn('AlertDialogBackdrop', props.className)}
  />
)
export const AlertDialogCloseCss = (props: AlertDialogComp.Close.Props) => (
  <AlertDialogComp.Close
    {...props}
    className={cn('AlertDialogClose', props.className)}
  />
)
export const AlertDialogDescriptionCss = (props: AlertDialogComp.Description.Props) => (
  <AlertDialogComp.Description
    {...props}
    className={cn('AlertDialogDescription', props.className)}
  />
)
export const AlertDialogPopupCss = (props: AlertDialogComp.Popup.Props) => (
  <AlertDialogComp.Popup
    {...props}
    className={cn('AlertDialogPopup', props.className)}
  />
)
export const AlertDialogPortalCss = (props: AlertDialogComp.Portal.Props) => (
  <AlertDialogComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('AlertDialogPortal', props.className)}
  />
)
export const AlertDialogTitleCss = (props: AlertDialogComp.Title.Props) => (
  <AlertDialogComp.Title
    {...props}
    className={cn('AlertDialogTitle', props.className)}
  />
)
export const AlertDialogTriggerCss = <Payload = unknown,>(props: AlertDialogComp.Trigger.Props<Payload>) => (
  <AlertDialogComp.Trigger
    {...props}
    className={cn('AlertDialogTrigger', props.className)}
  />
)
export const AlertDialogViewportCss = (props: AlertDialogComp.Viewport.Props) => (
  <AlertDialogComp.Viewport
    {...props}
    className={cn('AlertDialogViewport', props.className)}
  />
)

export namespace AlertDialog {
  export const Root = AlertDialogRootCss

  export namespace Root {
    export type State = AlertDialogComp.Root.State
    export type Props<Payload = unknown> = AlertDialogComp.Root.Props<Payload>
    export type Actions = AlertDialogComp.Root.Actions
    export type ChangeEventReason = AlertDialogComp.Root.ChangeEventReason
    export type ChangeEventDetails = AlertDialogComp.Root.ChangeEventDetails
  }

  export const Backdrop = AlertDialogBackdropCss

  export namespace Backdrop {
    export type Props = AlertDialogComp.Backdrop.Props
    export type State = AlertDialogComp.Backdrop.State
  }

  export const Close = AlertDialogCloseCss

  export namespace Close {
    export type Props = AlertDialogComp.Close.Props
    export type State = AlertDialogComp.Close.State
  }

  export const Description = AlertDialogDescriptionCss

  export namespace Description {
    export type Props = AlertDialogComp.Description.Props
    export type State = AlertDialogComp.Description.State
  }

  export const Popup = AlertDialogPopupCss

  export namespace Popup {
    export type Props = AlertDialogComp.Popup.Props
    export type State = AlertDialogComp.Popup.State
  }

  export const Portal = AlertDialogPortalCss

  export namespace Portal {
    export type State = AlertDialogComp.Portal.State
    export type Props = AlertDialogComp.Portal.Props
  }

  export const Title = AlertDialogTitleCss

  export namespace Title {
    export type Props = AlertDialogComp.Title.Props
    export type State = AlertDialogComp.Title.State
  }

  export const Trigger = AlertDialogTriggerCss

  export namespace Trigger {
    export type Props<Payload = unknown> = AlertDialogComp.Trigger.Props<Payload>
    export type State = AlertDialogComp.Trigger.State
  }

  export const Viewport = AlertDialogViewportCss

  export namespace Viewport {
    export type State = AlertDialogComp.Viewport.State
    export type Props = AlertDialogComp.Viewport.Props
  }

  export const Handle = AlertDialogComp.Handle
  export const createHandle = AlertDialogComp.createHandle
}

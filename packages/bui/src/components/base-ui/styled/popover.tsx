import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Popover as PopoverComp } from '@base-ui/react/popover'

export const PopoverRootCss = PopoverComp.Root
export const PopoverTriggerCss = <Payload = unknown,>(props: PopoverComp.Trigger.Props<Payload>) => (
  <PopoverComp.Trigger
    {...props}
    className={cn('PopoverTrigger', props.className)}
  />
)
export const PopoverPortalCss = (props: PopoverComp.Portal.Props) => (
  <PopoverComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('PopoverPortal', props.className)}
  />
)
export const PopoverPositionerCss = (props: PopoverComp.Positioner.Props) => (
  <PopoverComp.Positioner
    {...props}
    className={cn('PopoverPositioner', props.className)}
  />
)
export const PopoverPopupCss = (props: PopoverComp.Popup.Props) => (
  <PopoverComp.Popup
    {...props}
    className={cn('PopoverPopup', props.className)}
  />
)
export const PopoverArrowCss = (props: PopoverComp.Arrow.Props) => (
  <PopoverComp.Arrow
    {...props}
    className={cn('PopoverArrow', props.className)}
  />
)
export const PopoverBackdropCss = (props: PopoverComp.Backdrop.Props) => (
  <PopoverComp.Backdrop
    {...props}
    className={cn('PopoverBackdrop', props.className)}
  />
)
export const PopoverTitleCss = (props: PopoverComp.Title.Props) => (
  <PopoverComp.Title
    {...props}
    className={cn('PopoverTitle', props.className)}
  />
)
export const PopoverDescriptionCss = (props: PopoverComp.Description.Props) => (
  <PopoverComp.Description
    {...props}
    className={cn('PopoverDescription', props.className)}
  />
)
export const PopoverCloseCss = (props: PopoverComp.Close.Props) => (
  <PopoverComp.Close
    {...props}
    className={cn('PopoverClose', props.className)}
  />
)
export const PopoverViewportCss = (props: PopoverComp.Viewport.Props) => (
  <PopoverComp.Viewport
    {...props}
    className={cn('PopoverViewport', props.className)}
  />
)

export namespace Popover {
  export const Root = PopoverRootCss

  export namespace Root {
    export type State = PopoverComp.Root.State
    export type Props<Payload = unknown> = PopoverComp.Root.Props<Payload>
    export type Actions = PopoverComp.Root.Actions
    export type ChangeEventReason = PopoverComp.Root.ChangeEventReason
    export type ChangeEventDetails = PopoverComp.Root.ChangeEventDetails
  }

  export const Trigger = PopoverTriggerCss

  export namespace Trigger {
    export type State = PopoverComp.Trigger.State
    export type Props<Payload = unknown> = PopoverComp.Trigger.Props<Payload>
  }

  export const Portal = PopoverPortalCss

  export namespace Portal {
    export type State = PopoverComp.Portal.State
    export type Props = PopoverComp.Portal.Props
  }

  export const Positioner = PopoverPositionerCss

  export namespace Positioner {
    export type State = PopoverComp.Positioner.State
    export type Props = PopoverComp.Positioner.Props
  }

  export const Popup = PopoverPopupCss

  export namespace Popup {
    export type State = PopoverComp.Popup.State
    export type Props = PopoverComp.Popup.Props
  }

  export const Arrow = PopoverArrowCss

  export namespace Arrow {
    export type State = PopoverComp.Arrow.State
    export type Props = PopoverComp.Arrow.Props
  }

  export const Backdrop = PopoverBackdropCss

  export namespace Backdrop {
    export type State = PopoverComp.Backdrop.State
    export type Props = PopoverComp.Backdrop.Props
  }

  export const Title = PopoverTitleCss

  export namespace Title {
    export type State = PopoverComp.Title.State
    export type Props = PopoverComp.Title.Props
  }

  export const Description = PopoverDescriptionCss

  export namespace Description {
    export type State = PopoverComp.Description.State
    export type Props = PopoverComp.Description.Props
  }

  export const Close = PopoverCloseCss

  export namespace Close {
    export type State = PopoverComp.Close.State
    export type Props = PopoverComp.Close.Props
  }

  export const Viewport = PopoverViewportCss

  export namespace Viewport {
    export type Props = PopoverComp.Viewport.Props
    export type State = PopoverComp.Viewport.State
  }

  export const createHandle = PopoverComp.createHandle
  export const Handle = PopoverComp.Handle
}

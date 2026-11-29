import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Tooltip as TooltipComp } from '@base-ui/react/tooltip'

export const TooltipRootCss = TooltipComp.Root
export const TooltipTriggerCss = <Payload = unknown,>(props: TooltipComp.Trigger.Props<Payload>) => (
  <TooltipComp.Trigger
    {...props}
    className={cn('TooltipTrigger', props.className)}
  />
)
export const TooltipPortalCss = (props: TooltipComp.Portal.Props) => (
  <TooltipComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('TooltipPortal', props.className)}
  />
)
export const TooltipPositionerCss = (props: TooltipComp.Positioner.Props) => (
  <TooltipComp.Positioner
    {...props}
    className={cn('TooltipPositioner', props.className)}
  />
)
export const TooltipPopupCss = (props: TooltipComp.Popup.Props) => (
  <TooltipComp.Popup
    {...props}
    className={cn('TooltipPopup', props.className)}
  />
)
export const TooltipArrowCss = (props: TooltipComp.Arrow.Props) => (
  <TooltipComp.Arrow
    {...props}
    className={cn('TooltipArrow', props.className)}
  />
)
export const TooltipProviderCss = TooltipComp.Provider
export const TooltipViewportCss = (props: TooltipComp.Viewport.Props) => (
  <TooltipComp.Viewport
    {...props}
    className={cn('TooltipViewport', props.className)}
  />
)

export namespace Tooltip {
  export const Root = TooltipRootCss

  export namespace Root {
    export type State = TooltipComp.Root.State
    export type Props<Payload = unknown> = TooltipComp.Root.Props<Payload>
    export type Actions = TooltipComp.Root.Actions
    export type ChangeEventReason = TooltipComp.Root.ChangeEventReason
    export type ChangeEventDetails = TooltipComp.Root.ChangeEventDetails
  }

  export const Trigger = TooltipTriggerCss

  export namespace Trigger {
    export type State = TooltipComp.Trigger.State
    export type Props<Payload = unknown> = TooltipComp.Trigger.Props<Payload>
  }

  export const Portal = TooltipPortalCss

  export namespace Portal {
    export type State = TooltipComp.Portal.State
    export type Props = TooltipComp.Portal.Props
  }

  export const Positioner = TooltipPositionerCss

  export namespace Positioner {
    export type State = TooltipComp.Positioner.State
    export type Props = TooltipComp.Positioner.Props
  }

  export const Popup = TooltipPopupCss

  export namespace Popup {
    export type State = TooltipComp.Popup.State
    export type Props = TooltipComp.Popup.Props
  }

  export const Arrow = TooltipArrowCss

  export namespace Arrow {
    export type State = TooltipComp.Arrow.State
    export type Props = TooltipComp.Arrow.Props
  }

  export const Provider = TooltipProviderCss

  export namespace Provider {
    export type State = TooltipComp.Provider.State
    export type Props = TooltipComp.Provider.Props
  }

  export const Viewport = TooltipViewportCss

  export namespace Viewport {
    export type Props = TooltipComp.Viewport.Props
    export type State = TooltipComp.Viewport.State
  }

  export const createHandle = TooltipComp.createHandle
  export const Handle = TooltipComp.Handle
}

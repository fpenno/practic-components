import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { PreviewCard as PreviewCardComp } from '@base-ui/react/preview-card'

export const PreviewCardRootCss = PreviewCardComp.Root
export const PreviewCardPortalCss = (props: PreviewCardComp.Portal.Props) => (
  <PreviewCardComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('PreviewCardPortal', props.className)}
  />
)
export const PreviewCardTriggerCss = <Payload = unknown,>(props: PreviewCardComp.Trigger.Props<Payload>) => (
  <PreviewCardComp.Trigger
    {...props}
    className={cn('PreviewCardTrigger', props.className)}
  />
)
export const PreviewCardPositionerCss = (props: PreviewCardComp.Positioner.Props) => (
  <PreviewCardComp.Positioner
    {...props}
    className={cn('PreviewCardPositioner', props.className)}
  />
)
export const PreviewCardPopupCss = (props: PreviewCardComp.Popup.Props) => (
  <PreviewCardComp.Popup
    {...props}
    className={cn('PreviewCardPopup', props.className)}
  />
)
export const PreviewCardArrowCss = (props: PreviewCardComp.Arrow.Props) => (
  <PreviewCardComp.Arrow
    {...props}
    className={cn('PreviewCardArrow', props.className)}
  />
)
export const PreviewCardBackdropCss = (props: PreviewCardComp.Backdrop.Props) => (
  <PreviewCardComp.Backdrop
    {...props}
    className={cn('PreviewCardBackdrop', props.className)}
  />
)
export const PreviewCardViewportCss = (props: PreviewCardComp.Viewport.Props) => (
  <PreviewCardComp.Viewport
    {...props}
    className={cn('PreviewCardViewport', props.className)}
  />
)

export namespace PreviewCard {
  export const Root = PreviewCardRootCss

  export namespace Root {
    export type State = PreviewCardComp.Root.State
    export type Props<Payload = unknown> = PreviewCardComp.Root.Props<Payload>
    export type Actions = PreviewCardComp.Root.Actions
    export type ChangeEventReason = PreviewCardComp.Root.ChangeEventReason
    export type ChangeEventDetails = PreviewCardComp.Root.ChangeEventDetails
  }

  export const Portal = PreviewCardPortalCss

  export namespace Portal {
    export type State = PreviewCardComp.Portal.State
    export type Props = PreviewCardComp.Portal.Props
  }

  export const Trigger = PreviewCardTriggerCss

  export namespace Trigger {
    export type State = PreviewCardComp.Trigger.State
    export type Props<Payload = unknown> = PreviewCardComp.Trigger.Props<Payload>
  }

  export const Positioner = PreviewCardPositionerCss

  export namespace Positioner {
    export type State = PreviewCardComp.Positioner.State
    export type Props = PreviewCardComp.Positioner.Props
  }

  export const Popup = PreviewCardPopupCss

  export namespace Popup {
    export type State = PreviewCardComp.Popup.State
    export type Props = PreviewCardComp.Popup.Props
  }

  export const Arrow = PreviewCardArrowCss

  export namespace Arrow {
    export type State = PreviewCardComp.Arrow.State
    export type Props = PreviewCardComp.Arrow.Props
  }

  export const Backdrop = PreviewCardBackdropCss

  export namespace Backdrop {
    export type State = PreviewCardComp.Backdrop.State
    export type Props = PreviewCardComp.Backdrop.Props
  }

  export const Viewport = PreviewCardViewportCss

  export namespace Viewport {
    export type Props = PreviewCardComp.Viewport.Props
    export type State = PreviewCardComp.Viewport.State
  }

  export const createHandle = PreviewCardComp.createHandle
  export const Handle = PreviewCardComp.Handle
}

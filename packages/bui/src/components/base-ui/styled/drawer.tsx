import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Drawer as DrawerComp } from '@base-ui/react/drawer'

export const DrawerBackdropCss = (props: DrawerComp.Backdrop.Props) => (
  <DrawerComp.Backdrop
    {...props}
    className={cn('DrawerBackdrop', props.className)}
  />
)
export const DrawerCloseCss = (props: DrawerComp.Close.Props) => (
  <DrawerComp.Close
    {...props}
    className={cn('DrawerClose', props.className)}
  />
)
export const DrawerContentCss = (props: DrawerComp.Content.Props) => (
  <DrawerComp.Content
    {...props}
    className={cn('DrawerContent', props.className)}
  />
)
export const DrawerDescriptionCss = (props: DrawerComp.Description.Props) => (
  <DrawerComp.Description
    {...props}
    className={cn('DrawerDescription', props.className)}
  />
)
export const DrawerIndentCss = (props: DrawerComp.Indent.Props) => (
  <DrawerComp.Indent
    {...props}
    className={cn('DrawerIndent', props.className)}
  />
)
export const DrawerIndentBackgroundCss = (props: DrawerComp.IndentBackground.Props) => (
  <DrawerComp.IndentBackground
    {...props}
    className={cn('DrawerIndentBackground', props.className)}
  />
)
export const DrawerPopupCss = (props: DrawerComp.Popup.Props) => (
  <DrawerComp.Popup
    {...props}
    className={cn('DrawerPopup', props.className)}
  />
)
export const DrawerPortalCss = (props: DrawerComp.Portal.Props) => (
  <DrawerComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('DrawerPortal', props.className)}
  />
)
export const DrawerProviderCss = DrawerComp.Provider
export const DrawerRootCss = DrawerComp.Root
export const DrawerSwipeAreaCss = (props: DrawerComp.SwipeArea.Props) => (
  <DrawerComp.SwipeArea
    {...props}
    className={cn('DrawerSwipeArea', props.className)}
  />
)
export const DrawerTitleCss = (props: DrawerComp.Title.Props) => (
  <DrawerComp.Title
    {...props}
    className={cn('DrawerTitle', props.className)}
  />
)
export const DrawerTriggerCss = <Payload = unknown,>(props: DrawerComp.Trigger.Props<Payload>) => (
  <DrawerComp.Trigger
    {...props}
    className={cn('DrawerTrigger', props.className)}
  />
)
export const DrawerViewportCss = (props: DrawerComp.Viewport.Props) => (
  <DrawerComp.Viewport
    {...props}
    className={cn('DrawerViewport', props.className)}
  />
)

export namespace Drawer {
  export const Backdrop = DrawerBackdropCss

  export namespace Backdrop {
    export type Props = DrawerComp.Backdrop.Props
    export type State = DrawerComp.Backdrop.State
  }

  export const Close = DrawerCloseCss

  export namespace Close {
    export type Props = DrawerComp.Close.Props
    export type State = DrawerComp.Close.State
  }

  export const Content = DrawerContentCss

  export namespace Content {
    export type Props = DrawerComp.Content.Props
    export type State = DrawerComp.Content.State
  }

  export const Description = DrawerDescriptionCss

  export namespace Description {
    export type Props = DrawerComp.Description.Props
    export type State = DrawerComp.Description.State
  }

  export const Indent = DrawerIndentCss

  export namespace Indent {
    export type State = DrawerComp.Indent.State
    export type Props = DrawerComp.Indent.Props
  }

  export const IndentBackground = DrawerIndentBackgroundCss

  export namespace IndentBackground {
    export type State = DrawerComp.IndentBackground.State
    export type Props = DrawerComp.IndentBackground.Props
  }

  export const Popup = DrawerPopupCss

  export namespace Popup {
    export type Props = DrawerComp.Popup.Props
    export type State = DrawerComp.Popup.State
  }

  export const Portal = DrawerPortalCss

  export namespace Portal {
    export type Props = DrawerComp.Portal.Props
    export type State = DrawerComp.Portal.State
  }

  export const Provider = DrawerProviderCss

  export namespace Provider {
    export type State = DrawerComp.Provider.State
    export type Props = DrawerComp.Provider.Props
  }

  export const Root = DrawerRootCss

  export namespace Root {
    export type State = DrawerComp.Root.State
    export type Props<Payload = unknown> = DrawerComp.Root.Props<Payload>
    export type Actions = DrawerComp.Root.Actions
    export type ChangeEventReason = DrawerComp.Root.ChangeEventReason
    export type ChangeEventDetails = DrawerComp.Root.ChangeEventDetails
    export type SnapPointChangeEventReason = DrawerComp.Root.SnapPointChangeEventReason
    export type SnapPointChangeEventDetails = DrawerComp.Root.SnapPointChangeEventDetails
    export type SnapPoint = DrawerComp.Root.SnapPoint
  }

  export const SwipeArea = DrawerSwipeAreaCss

  export namespace SwipeArea {
    export type Props = DrawerComp.SwipeArea.Props
    export type State = DrawerComp.SwipeArea.State
  }

  export const Title = DrawerTitleCss

  export namespace Title {
    export type Props = DrawerComp.Title.Props
    export type State = DrawerComp.Title.State
  }

  export const Trigger = DrawerTriggerCss

  export namespace Trigger {
    export type Props<Payload = unknown> = DrawerComp.Trigger.Props<Payload>
    export type State = DrawerComp.Trigger.State
  }

  export const Viewport = DrawerViewportCss

  export namespace Viewport {
    export type Props = DrawerComp.Viewport.Props
    export type State = DrawerComp.Viewport.State
  }

  export const createHandle = DrawerComp.createHandle
  export const Handle = DrawerComp.Handle
}

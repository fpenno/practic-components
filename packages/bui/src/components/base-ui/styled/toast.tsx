import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Toast as ToastComp } from '@base-ui/react/toast'

export const ToastProviderCss = ToastComp.Provider
export const ToastViewportCss = (props: ToastComp.Viewport.Props) => (
  <ToastComp.Viewport
    {...props}
    className={cn('ToastViewport', props.className)}
  />
)
export const ToastRootCss = (props: ToastComp.Root.Props) => (
  <ToastComp.Root
    {...props}
    className={cn('ToastRoot', props.className)}
  />
)
export const ToastContentCss = (props: ToastComp.Content.Props) => (
  <ToastComp.Content
    {...props}
    className={cn('ToastContent', props.className)}
  />
)
export const ToastDescriptionCss = (props: ToastComp.Description.Props) => (
  <ToastComp.Description
    {...props}
    className={cn('ToastDescription', props.className)}
  />
)
export const ToastTitleCss = (props: ToastComp.Title.Props) => (
  <ToastComp.Title
    {...props}
    className={cn('ToastTitle', props.className)}
  />
)
export const ToastCloseCss = (props: ToastComp.Close.Props) => (
  <ToastComp.Close
    {...props}
    className={cn('ToastClose', props.className)}
  />
)
export const ToastActionCss = (props: ToastComp.Action.Props) => (
  <ToastComp.Action
    {...props}
    className={cn('ToastAction', props.className)}
  />
)
export const ToastPortalCss = (props: ToastComp.Portal.Props) => (
  <ToastComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('ToastPortal', props.className)}
  />
)
export const ToastPositionerCss = (props: ToastComp.Positioner.Props) => (
  <ToastComp.Positioner
    {...props}
    className={cn('ToastPositioner', props.className)}
  />
)
export const ToastArrowCss = (props: ToastComp.Arrow.Props) => (
  <ToastComp.Arrow
    {...props}
    className={cn('ToastArrow', props.className)}
  />
)

export namespace Toast {
  export const Provider = ToastProviderCss

  export namespace Provider {
    export type State = ToastComp.Provider.State
    export type Props = ToastComp.Provider.Props
  }

  export const Viewport = ToastViewportCss

  export namespace Viewport {
    export type State = ToastComp.Viewport.State
    export type Props = ToastComp.Viewport.Props
  }

  export const Root = ToastRootCss

  export namespace Root {
    export type ToastObject = ToastComp.Root.ToastObject
    export type State = ToastComp.Root.State
    export type Props = ToastComp.Root.Props
  }

  export const Content = ToastContentCss

  export namespace Content {
    export type State = ToastComp.Content.State
    export type Props = ToastComp.Content.Props
  }

  export const Description = ToastDescriptionCss

  export namespace Description {
    export type State = ToastComp.Description.State
    export type Props = ToastComp.Description.Props
  }

  export const Title = ToastTitleCss

  export namespace Title {
    export type State = ToastComp.Title.State
    export type Props = ToastComp.Title.Props
  }

  export const Close = ToastCloseCss

  export namespace Close {
    export type State = ToastComp.Close.State
    export type Props = ToastComp.Close.Props
  }

  export const Action = ToastActionCss

  export namespace Action {
    export type State = ToastComp.Action.State
    export type Props = ToastComp.Action.Props
  }

  export const Portal = ToastPortalCss

  export namespace Portal {
    export type State = ToastComp.Portal.State
    export type Props = ToastComp.Portal.Props
  }

  export const Positioner = ToastPositionerCss

  export namespace Positioner {
    export type State = ToastComp.Positioner.State
    export type Props = ToastComp.Positioner.Props
  }

  export const Arrow = ToastArrowCss

  export namespace Arrow {
    export type State = ToastComp.Arrow.State
    export type Props = ToastComp.Arrow.Props
  }

  export const useToastManager = ToastComp.useToastManager
  export const createToastManager = ToastComp.createToastManager
}

import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { NavigationMenu as NavigationMenuComp } from '@base-ui/react/navigation-menu'

export const NavigationMenuRootCss = (props: NavigationMenuComp.Root.Props) => (
  <NavigationMenuComp.Root
    {...props}
    className={cn('NavigationMenuRoot', props.className)}
  />
)
export const NavigationMenuListCss = (props: NavigationMenuComp.List.Props) => (
  <NavigationMenuComp.List
    {...props}
    className={cn('NavigationMenuList', props.className)}
  />
)
export const NavigationMenuItemCss = (props: NavigationMenuComp.Item.Props) => (
  <NavigationMenuComp.Item
    {...props}
    className={cn('NavigationMenuItem', props.className)}
  />
)
export const NavigationMenuContentCss = (props: NavigationMenuComp.Content.Props) => (
  <NavigationMenuComp.Content
    {...props}
    className={cn('NavigationMenuContent', props.className)}
  />
)
export const NavigationMenuTriggerCss = (props: NavigationMenuComp.Trigger.Props) => (
  <NavigationMenuComp.Trigger
    {...props}
    className={cn('NavigationMenuTrigger', props.className)}
  />
)
export const NavigationMenuPortalCss = (props: NavigationMenuComp.Portal.Props) => (
  <NavigationMenuComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('NavigationMenuPortal', props.className)}
  />
)
export const NavigationMenuPositionerCss = (props: NavigationMenuComp.Positioner.Props) => (
  <NavigationMenuComp.Positioner
    {...props}
    className={cn('NavigationMenuPositioner', props.className)}
  />
)
export type NavigationMenuViewportCssProps = Omit<NavigationMenuComp.Viewport.Props, 'children'>

export const NavigationMenuViewportCss = (props: NavigationMenuViewportCssProps) => (
  <NavigationMenuComp.Viewport
    {...props}
    className={cn('NavigationMenuViewport', props.className)}
  />
)
export const NavigationMenuBackdropCss = (props: NavigationMenuComp.Backdrop.Props) => (
  <NavigationMenuComp.Backdrop
    {...props}
    className={cn('NavigationMenuBackdrop', props.className)}
  />
)
export const NavigationMenuPopupCss = (props: NavigationMenuComp.Popup.Props) => (
  <NavigationMenuComp.Popup
    {...props}
    className={cn('NavigationMenuPopup', props.className)}
  />
)
export const NavigationMenuArrowCss = (props: NavigationMenuComp.Arrow.Props) => (
  <NavigationMenuComp.Arrow
    {...props}
    className={cn('NavigationMenuArrow', props.className)}
  />
)
export const NavigationMenuLinkCss = (props: NavigationMenuComp.Link.Props) => (
  <NavigationMenuComp.Link
    {...props}
    className={cn('NavigationMenuLink', props.className)}
  />
)
export const NavigationMenuIconCss = (props: NavigationMenuComp.Icon.Props) => (
  <NavigationMenuComp.Icon
    {...props}
    className={cn('NavigationMenuIcon', props.className)}
  />
)

export namespace NavigationMenu {
  export const Root = NavigationMenuRootCss

  export namespace Root {
    export type State = NavigationMenuComp.Root.State
    export type Props = NavigationMenuComp.Root.Props
    export type Value = NavigationMenuComp.Root.Value
    export type Actions = NavigationMenuComp.Root.Actions
    export type ChangeEventReason = NavigationMenuComp.Root.ChangeEventReason
    export type ChangeEventDetails = NavigationMenuComp.Root.ChangeEventDetails
  }

  export const List = NavigationMenuListCss

  export namespace List {
    export type State = NavigationMenuComp.List.State
    export type Props = NavigationMenuComp.List.Props
  }

  export const Item = NavigationMenuItemCss

  export namespace Item {
    export type State = NavigationMenuComp.Item.State
    export type Props = NavigationMenuComp.Item.Props
  }

  export const Content = NavigationMenuContentCss

  export namespace Content {
    export type State = NavigationMenuComp.Content.State
    export type Props = NavigationMenuComp.Content.Props
  }

  export const Trigger = NavigationMenuTriggerCss

  export namespace Trigger {
    export type State = NavigationMenuComp.Trigger.State
    export type Props = NavigationMenuComp.Trigger.Props
  }

  export const Portal = NavigationMenuPortalCss

  export namespace Portal {
    export type State = NavigationMenuComp.Portal.State
    export type Props = NavigationMenuComp.Portal.Props
  }

  export const Positioner = NavigationMenuPositionerCss

  export namespace Positioner {
    export type State = NavigationMenuComp.Positioner.State
    export type Props = NavigationMenuComp.Positioner.Props
  }

  export const Viewport = NavigationMenuViewportCss

  export namespace Viewport {
    export type State = NavigationMenuComp.Viewport.State
    export type Props = NavigationMenuViewportCssProps
  }

  export const Backdrop = NavigationMenuBackdropCss

  export namespace Backdrop {
    export type State = NavigationMenuComp.Backdrop.State
    export type Props = NavigationMenuComp.Backdrop.Props
  }

  export const Popup = NavigationMenuPopupCss

  export namespace Popup {
    export type State = NavigationMenuComp.Popup.State
    export type Props = NavigationMenuComp.Popup.Props
  }

  export const Arrow = NavigationMenuArrowCss

  export namespace Arrow {
    export type State = NavigationMenuComp.Arrow.State
    export type Props = NavigationMenuComp.Arrow.Props
  }

  export const Link = NavigationMenuLinkCss

  export namespace Link {
    export type State = NavigationMenuComp.Link.State
    export type Props = NavigationMenuComp.Link.Props
  }

  export const Icon = NavigationMenuIconCss

  export namespace Icon {
    export type State = NavigationMenuComp.Icon.State
    export type Props = NavigationMenuComp.Icon.Props
  }
}

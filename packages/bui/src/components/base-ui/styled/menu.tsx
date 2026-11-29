import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Menu as MenuComp } from '@base-ui/react/menu'

export const MenuArrowCss = (props: MenuComp.Arrow.Props) => (
  <MenuComp.Arrow
    {...props}
    className={cn('MenuArrow', props.className)}
  />
)
export const MenuBackdropCss = (props: MenuComp.Backdrop.Props) => (
  <MenuComp.Backdrop
    {...props}
    className={cn('MenuBackdrop', props.className)}
  />
)
export const MenuCheckboxItemCss = (props: MenuComp.CheckboxItem.Props) => (
  <MenuComp.CheckboxItem
    {...props}
    className={cn('MenuCheckboxItem', props.className)}
  />
)
export const MenuCheckboxItemIndicatorCss = (props: MenuComp.CheckboxItemIndicator.Props) => (
  <MenuComp.CheckboxItemIndicator
    {...props}
    className={cn('MenuCheckboxItemIndicator', props.className)}
  />
)
export const MenuGroupCss = (props: MenuComp.Group.Props) => (
  <MenuComp.Group
    {...props}
    className={cn('MenuGroup', props.className)}
  />
)
export const MenuGroupLabelCss = (props: MenuComp.GroupLabel.Props) => (
  <MenuComp.GroupLabel
    {...props}
    className={cn('MenuGroupLabel', props.className)}
  />
)
export const MenuItemCss = (props: MenuComp.Item.Props) => (
  <MenuComp.Item
    {...props}
    className={cn('MenuItem', props.className)}
  />
)
export const MenuLinkItemCss = (props: MenuComp.LinkItem.Props) => (
  <MenuComp.LinkItem
    {...props}
    className={cn('MenuLinkItem', props.className)}
  />
)
export const MenuPopupCss = (props: MenuComp.Popup.Props) => (
  <MenuComp.Popup
    {...props}
    className={cn('MenuPopup', props.className)}
  />
)
export const MenuPortalCss = (props: MenuComp.Portal.Props) => (
  <MenuComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('MenuPortal', props.className)}
  />
)
export const MenuPositionerCss = (props: MenuComp.Positioner.Props) => (
  <MenuComp.Positioner
    {...props}
    className={cn('MenuPositioner', props.className)}
  />
)
export const MenuRadioGroupCss = (props: MenuComp.RadioGroup.Props) => (
  <MenuComp.RadioGroup
    {...props}
    className={cn('MenuRadioGroup', props.className)}
  />
)
export const MenuRadioItemCss = (props: MenuComp.RadioItem.Props) => (
  <MenuComp.RadioItem
    {...props}
    className={cn('MenuRadioItem', props.className)}
  />
)
export const MenuRadioItemIndicatorCss = (props: MenuComp.RadioItemIndicator.Props) => (
  <MenuComp.RadioItemIndicator
    {...props}
    className={cn('MenuRadioItemIndicator', props.className)}
  />
)
export const MenuRootCss = MenuComp.Root
export const MenuSubmenuRootCss = MenuComp.SubmenuRoot
export const MenuTriggerCss = <Payload = unknown,>(props: MenuComp.Trigger.Props<Payload>) => (
  <MenuComp.Trigger
    {...props}
    className={cn('MenuTrigger', props.className)}
  />
)
export const MenuViewportCss = (props: MenuComp.Viewport.Props) => (
  <MenuComp.Viewport
    {...props}
    className={cn('MenuViewport', props.className)}
  />
)
export const MenuSeparatorCss = (props: MenuComp.Separator.Props) => (
  <MenuComp.Separator
    {...props}
    className={cn('MenuSeparator', props.className)}
  />
)
export const MenuSubmenuTriggerCss = (props: MenuComp.SubmenuTrigger.Props) => (
  <MenuComp.SubmenuTrigger
    {...props}
    className={cn('MenuSubmenuTrigger', props.className)}
  />
)

export namespace Menu {
  export const Arrow = MenuArrowCss

  export namespace Arrow {
    export type State = MenuComp.Arrow.State
    export type Props = MenuComp.Arrow.Props
  }

  export const Backdrop = MenuBackdropCss

  export namespace Backdrop {
    export type State = MenuComp.Backdrop.State
    export type Props = MenuComp.Backdrop.Props
  }

  export const CheckboxItem = MenuCheckboxItemCss

  export namespace CheckboxItem {
    export type State = MenuComp.CheckboxItem.State
    export type Props = MenuComp.CheckboxItem.Props
    export type ChangeEventReason = MenuComp.CheckboxItem.ChangeEventReason
    export type ChangeEventDetails = MenuComp.CheckboxItem.ChangeEventDetails
  }

  export const CheckboxItemIndicator = MenuCheckboxItemIndicatorCss

  export namespace CheckboxItemIndicator {
    export type Props = MenuComp.CheckboxItemIndicator.Props
    export type State = MenuComp.CheckboxItemIndicator.State
  }

  export const Group = MenuGroupCss

  export namespace Group {
    export type Props = MenuComp.Group.Props
    export type State = MenuComp.Group.State
  }

  export const GroupLabel = MenuGroupLabelCss

  export namespace GroupLabel {
    export type Props = MenuComp.GroupLabel.Props
    export type State = MenuComp.GroupLabel.State
  }

  export const Item = MenuItemCss

  export namespace Item {
    export type State = MenuComp.Item.State
    export type Props = MenuComp.Item.Props
  }

  export const LinkItem = MenuLinkItemCss

  export namespace LinkItem {
    export type State = MenuComp.LinkItem.State
    export type Props = MenuComp.LinkItem.Props
  }

  export const Popup = MenuPopupCss

  export namespace Popup {
    export type Props = MenuComp.Popup.Props
    export type State = MenuComp.Popup.State
  }

  export const Portal = MenuPortalCss

  export namespace Portal {
    export type State = MenuComp.Portal.State
    export type Props = MenuComp.Portal.Props
  }

  export const Positioner = MenuPositionerCss

  export namespace Positioner {
    export type State = MenuComp.Positioner.State
    export type Props = MenuComp.Positioner.Props
  }

  export const RadioGroup = MenuRadioGroupCss

  export namespace RadioGroup {
    export type Props = MenuComp.RadioGroup.Props
    export type State = MenuComp.RadioGroup.State
    export type ChangeEventReason = MenuComp.RadioGroup.ChangeEventReason
    export type ChangeEventDetails = MenuComp.RadioGroup.ChangeEventDetails
  }

  export const RadioItem = MenuRadioItemCss

  export namespace RadioItem {
    export type State = MenuComp.RadioItem.State
    export type Props = MenuComp.RadioItem.Props
  }

  export const RadioItemIndicator = MenuRadioItemIndicatorCss

  export namespace RadioItemIndicator {
    export type Props = MenuComp.RadioItemIndicator.Props
    export type State = MenuComp.RadioItemIndicator.State
  }

  export const Root = MenuRootCss

  export namespace Root {
    export type State = MenuComp.Root.State
    export type Props<Payload = unknown> = MenuComp.Root.Props<Payload>
    export type Actions = MenuComp.Root.Actions
    export type ChangeEventReason = MenuComp.Root.ChangeEventReason
    export type ChangeEventDetails = MenuComp.Root.ChangeEventDetails
    export type Orientation = MenuComp.Root.Orientation
  }

  export const SubmenuRoot = MenuSubmenuRootCss

  export namespace SubmenuRoot {
    export type Props = MenuComp.SubmenuRoot.Props
    export type State = MenuComp.SubmenuRoot.State
    export type ChangeEventReason = MenuComp.SubmenuRoot.ChangeEventReason
    export type ChangeEventDetails = MenuComp.SubmenuRoot.ChangeEventDetails
  }

  export const Trigger = MenuTriggerCss

  export namespace Trigger {
    export type Props<Payload = unknown> = MenuComp.Trigger.Props<Payload>
    export type State = MenuComp.Trigger.State
  }

  export const Viewport = MenuViewportCss

  export namespace Viewport {
    export type Props = MenuComp.Viewport.Props
    export type State = MenuComp.Viewport.State
  }

  export const Separator = MenuSeparatorCss

  export namespace Separator {
    export type Props = MenuComp.Separator.Props
    export type State = MenuComp.Separator.State
  }

  export const SubmenuTrigger = MenuSubmenuTriggerCss

  export namespace SubmenuTrigger {
    export type Props = MenuComp.SubmenuTrigger.Props
    export type State = MenuComp.SubmenuTrigger.State
  }

  export const Handle = MenuComp.Handle
  export const createHandle = MenuComp.createHandle
}

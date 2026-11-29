import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { ContextMenu as ContextMenuComp } from '@base-ui/react/context-menu'

export const ContextMenuRootCss = ContextMenuComp.Root
export const ContextMenuTriggerCss = (props: ContextMenuComp.Trigger.Props) => (
  <ContextMenuComp.Trigger
    {...props}
    className={cn('ContextMenuTrigger', props.className)}
  />
)
export const ContextMenuBackdropCss = (props: ContextMenuComp.Backdrop.Props) => (
  <ContextMenuComp.Backdrop
    {...props}
    className={cn('ContextMenuBackdrop', props.className)}
  />
)
export const ContextMenuPortalCss = (props: ContextMenuComp.Portal.Props) => (
  <ContextMenuComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('ContextMenuPortal', props.className)}
  />
)
export const ContextMenuPositionerCss = (props: ContextMenuComp.Positioner.Props) => (
  <ContextMenuComp.Positioner
    {...props}
    className={cn('ContextMenuPositioner', props.className)}
  />
)
export const ContextMenuPopupCss = (props: ContextMenuComp.Popup.Props) => (
  <ContextMenuComp.Popup
    {...props}
    className={cn('ContextMenuPopup', props.className)}
  />
)
export const ContextMenuArrowCss = (props: ContextMenuComp.Arrow.Props) => (
  <ContextMenuComp.Arrow
    {...props}
    className={cn('ContextMenuArrow', props.className)}
  />
)
export const ContextMenuGroupCss = (props: ContextMenuComp.Group.Props) => (
  <ContextMenuComp.Group
    {...props}
    className={cn('ContextMenuGroup', props.className)}
  />
)
export const ContextMenuGroupLabelCss = (props: ContextMenuComp.GroupLabel.Props) => (
  <ContextMenuComp.GroupLabel
    {...props}
    className={cn('ContextMenuGroupLabel', props.className)}
  />
)
export const ContextMenuItemCss = (props: ContextMenuComp.Item.Props) => (
  <ContextMenuComp.Item
    {...props}
    className={cn('ContextMenuItem', props.className)}
  />
)
export const ContextMenuCheckboxItemCss = (props: ContextMenuComp.CheckboxItem.Props) => (
  <ContextMenuComp.CheckboxItem
    {...props}
    className={cn('ContextMenuCheckboxItem', props.className)}
  />
)
export const ContextMenuCheckboxItemIndicatorCss = (props: ContextMenuComp.CheckboxItemIndicator.Props) => (
  <ContextMenuComp.CheckboxItemIndicator
    {...props}
    className={cn('ContextMenuCheckboxItemIndicator', props.className)}
  />
)
export const ContextMenuLinkItemCss = (props: ContextMenuComp.LinkItem.Props) => (
  <ContextMenuComp.LinkItem
    {...props}
    className={cn('ContextMenuLinkItem', props.className)}
  />
)
export const ContextMenuRadioGroupCss = (props: ContextMenuComp.RadioGroup.Props) => (
  <ContextMenuComp.RadioGroup
    {...props}
    className={cn('ContextMenuRadioGroup', props.className)}
  />
)
export const ContextMenuRadioItemCss = (props: ContextMenuComp.RadioItem.Props) => (
  <ContextMenuComp.RadioItem
    {...props}
    className={cn('ContextMenuRadioItem', props.className)}
  />
)
export const ContextMenuRadioItemIndicatorCss = (props: ContextMenuComp.RadioItemIndicator.Props) => (
  <ContextMenuComp.RadioItemIndicator
    {...props}
    className={cn('ContextMenuRadioItemIndicator', props.className)}
  />
)
export const ContextMenuSubmenuRootCss = ContextMenuComp.SubmenuRoot
export const ContextMenuSubmenuTriggerCss = (props: ContextMenuComp.SubmenuTrigger.Props) => (
  <ContextMenuComp.SubmenuTrigger
    {...props}
    className={cn('ContextMenuSubmenuTrigger', props.className)}
  />
)
export const ContextMenuSeparatorCss = (props: ContextMenuComp.Separator.Props) => (
  <ContextMenuComp.Separator
    {...props}
    className={cn('ContextMenuSeparator', props.className)}
  />
)

export namespace ContextMenu {
  export const Root = ContextMenuRootCss

  export namespace Root {
    export type State = ContextMenuComp.Root.State
    export type Props = ContextMenuComp.Root.Props
    export type Actions = ContextMenuComp.Root.Actions
    export type ChangeEventReason = ContextMenuComp.Root.ChangeEventReason
    export type ChangeEventDetails = ContextMenuComp.Root.ChangeEventDetails
  }

  export const Trigger = ContextMenuTriggerCss

  export namespace Trigger {
    export type State = ContextMenuComp.Trigger.State
    export type Props = ContextMenuComp.Trigger.Props
  }

  export const Backdrop = ContextMenuBackdropCss

  export namespace Backdrop {
    export type State = ContextMenuComp.Backdrop.State
    export type Props = ContextMenuComp.Backdrop.Props
  }

  export const Portal = ContextMenuPortalCss

  export namespace Portal {
    export type State = ContextMenuComp.Portal.State
    export type Props = ContextMenuComp.Portal.Props
  }

  export const Positioner = ContextMenuPositionerCss

  export namespace Positioner {
    export type State = ContextMenuComp.Positioner.State
    export type Props = ContextMenuComp.Positioner.Props
  }

  export const Popup = ContextMenuPopupCss

  export namespace Popup {
    export type Props = ContextMenuComp.Popup.Props
    export type State = ContextMenuComp.Popup.State
  }

  export const Arrow = ContextMenuArrowCss

  export namespace Arrow {
    export type State = ContextMenuComp.Arrow.State
    export type Props = ContextMenuComp.Arrow.Props
  }

  export const Group = ContextMenuGroupCss

  export namespace Group {
    export type Props = ContextMenuComp.Group.Props
    export type State = ContextMenuComp.Group.State
  }

  export const GroupLabel = ContextMenuGroupLabelCss

  export namespace GroupLabel {
    export type Props = ContextMenuComp.GroupLabel.Props
    export type State = ContextMenuComp.GroupLabel.State
  }

  export const Item = ContextMenuItemCss

  export namespace Item {
    export type State = ContextMenuComp.Item.State
    export type Props = ContextMenuComp.Item.Props
  }

  export const CheckboxItem = ContextMenuCheckboxItemCss

  export namespace CheckboxItem {
    export type State = ContextMenuComp.CheckboxItem.State
    export type Props = ContextMenuComp.CheckboxItem.Props
    export type ChangeEventReason = ContextMenuComp.CheckboxItem.ChangeEventReason
    export type ChangeEventDetails = ContextMenuComp.CheckboxItem.ChangeEventDetails
  }

  export const CheckboxItemIndicator = ContextMenuCheckboxItemIndicatorCss

  export namespace CheckboxItemIndicator {
    export type Props = ContextMenuComp.CheckboxItemIndicator.Props
    export type State = ContextMenuComp.CheckboxItemIndicator.State
  }

  export const LinkItem = ContextMenuLinkItemCss

  export namespace LinkItem {
    export type State = ContextMenuComp.LinkItem.State
    export type Props = ContextMenuComp.LinkItem.Props
  }

  export const RadioGroup = ContextMenuRadioGroupCss

  export namespace RadioGroup {
    export type Props = ContextMenuComp.RadioGroup.Props
    export type State = ContextMenuComp.RadioGroup.State
    export type ChangeEventReason = ContextMenuComp.RadioGroup.ChangeEventReason
    export type ChangeEventDetails = ContextMenuComp.RadioGroup.ChangeEventDetails
  }

  export const RadioItem = ContextMenuRadioItemCss

  export namespace RadioItem {
    export type State = ContextMenuComp.RadioItem.State
    export type Props = ContextMenuComp.RadioItem.Props
  }

  export const RadioItemIndicator = ContextMenuRadioItemIndicatorCss

  export namespace RadioItemIndicator {
    export type Props = ContextMenuComp.RadioItemIndicator.Props
    export type State = ContextMenuComp.RadioItemIndicator.State
  }

  export const SubmenuRoot = ContextMenuSubmenuRootCss

  export namespace SubmenuRoot {
    export type Props = ContextMenuComp.SubmenuRoot.Props
    export type State = ContextMenuComp.SubmenuRoot.State
    export type ChangeEventReason = ContextMenuComp.SubmenuRoot.ChangeEventReason
    export type ChangeEventDetails = ContextMenuComp.SubmenuRoot.ChangeEventDetails
  }

  export const SubmenuTrigger = ContextMenuSubmenuTriggerCss

  export namespace SubmenuTrigger {
    export type Props = ContextMenuComp.SubmenuTrigger.Props
    export type State = ContextMenuComp.SubmenuTrigger.State
  }

  export const Separator = ContextMenuSeparatorCss

  export namespace Separator {
    export type Props = ContextMenuComp.Separator.Props
    export type State = ContextMenuComp.Separator.State
  }
}

import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Select as SelectComp } from '@base-ui/react/select'

export const SelectRootCss = SelectComp.Root
export const SelectLabelCss = (props: SelectComp.Label.Props) => (
  <SelectComp.Label
    {...props}
    className={cn('SelectLabel', props.className)}
  />
)
export const SelectTriggerCss = (props: SelectComp.Trigger.Props) => (
  <SelectComp.Trigger
    {...props}
    className={cn('SelectTrigger', props.className)}
  />
)
export const SelectValueCss = (props: SelectComp.Value.Props) => (
  <SelectComp.Value
    {...props}
    className={cn('SelectValue', props.className)}
  />
)
export const SelectIconCss = (props: SelectComp.Icon.Props) => (
  <SelectComp.Icon
    {...props}
    className={cn('SelectIcon', props.className)}
  />
)
export const SelectPortalCss = (props: SelectComp.Portal.Props) => (
  <SelectComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('SelectPortal', props.className)}
  />
)
export const SelectBackdropCss = (props: SelectComp.Backdrop.Props) => (
  <SelectComp.Backdrop
    {...props}
    className={cn('SelectBackdrop', props.className)}
  />
)
export const SelectPositionerCss = (props: SelectComp.Positioner.Props) => (
  <SelectComp.Positioner
    {...props}
    className={cn('SelectPositioner', props.className)}
  />
)
export const SelectPopupCss = (props: SelectComp.Popup.Props) => (
  <SelectComp.Popup
    {...props}
    className={cn('SelectPopup', props.className)}
  />
)
export const SelectListCss = (props: SelectComp.List.Props) => (
  <SelectComp.List
    {...props}
    className={cn('SelectList', props.className)}
  />
)
export const SelectItemCss = (props: SelectComp.Item.Props) => (
  <SelectComp.Item
    {...props}
    className={cn('SelectItem', props.className)}
  />
)
export const SelectItemIndicatorCss = (props: SelectComp.ItemIndicator.Props) => (
  <SelectComp.ItemIndicator
    {...props}
    className={cn('SelectItemIndicator', props.className)}
  />
)
export const SelectItemTextCss = (props: SelectComp.ItemText.Props) => (
  <SelectComp.ItemText
    {...props}
    className={cn('SelectItemText', props.className)}
  />
)
export const SelectArrowCss = (props: SelectComp.Arrow.Props) => (
  <SelectComp.Arrow
    {...props}
    className={cn('SelectArrow', props.className)}
  />
)
export const SelectScrollDownArrowCss = (props: SelectComp.ScrollDownArrow.Props) => (
  <SelectComp.ScrollDownArrow
    {...props}
    className={cn('SelectScrollDownArrow', props.className)}
  />
)
export const SelectScrollUpArrowCss = (props: SelectComp.ScrollUpArrow.Props) => (
  <SelectComp.ScrollUpArrow
    {...props}
    className={cn('SelectScrollUpArrow', props.className)}
  />
)
export const SelectGroupCss = (props: SelectComp.Group.Props) => (
  <SelectComp.Group
    {...props}
    className={cn('SelectGroup', props.className)}
  />
)
export const SelectGroupLabelCss = (props: SelectComp.GroupLabel.Props) => (
  <SelectComp.GroupLabel
    {...props}
    className={cn('SelectGroupLabel', props.className)}
  />
)
export const SelectSeparatorCss = (props: SelectComp.Separator.Props) => (
  <SelectComp.Separator
    {...props}
    className={cn('SelectSeparator', props.className)}
  />
)

export namespace Select {
  export const Root = SelectRootCss

  export namespace Root {
    export type Props<Value, Multiple extends boolean | undefined = false> = SelectComp.Root.Props<Value, Multiple>
    export type State = SelectComp.Root.State
    export type Actions = SelectComp.Root.Actions
    export type ChangeEventReason = SelectComp.Root.ChangeEventReason
    export type ChangeEventDetails = SelectComp.Root.ChangeEventDetails
  }

  export const Label = SelectLabelCss

  export namespace Label {
    export type State = SelectComp.Label.State
    export type Props = SelectComp.Label.Props
  }

  export const Trigger = SelectTriggerCss

  export namespace Trigger {
    export type State = SelectComp.Trigger.State
    export type Props = SelectComp.Trigger.Props
  }

  export const Value = SelectValueCss

  export namespace Value {
    export type State = SelectComp.Value.State
    export type Props = SelectComp.Value.Props
  }

  export const Icon = SelectIconCss

  export namespace Icon {
    export type State = SelectComp.Icon.State
    export type Props = SelectComp.Icon.Props
  }

  export const Portal = SelectPortalCss

  export namespace Portal {
    export type State = SelectComp.Portal.State
    export type Props = SelectComp.Portal.Props
  }

  export const Backdrop = SelectBackdropCss

  export namespace Backdrop {
    export type State = SelectComp.Backdrop.State
    export type Props = SelectComp.Backdrop.Props
  }

  export const Positioner = SelectPositionerCss

  export namespace Positioner {
    export type State = SelectComp.Positioner.State
    export type Props = SelectComp.Positioner.Props
  }

  export const Popup = SelectPopupCss

  export namespace Popup {
    export type Props = SelectComp.Popup.Props
    export type State = SelectComp.Popup.State
  }

  export const List = SelectListCss

  export namespace List {
    export type Props = SelectComp.List.Props
    export type State = SelectComp.List.State
  }

  export const Item = SelectItemCss

  export namespace Item {
    export type State = SelectComp.Item.State
    export type Props = SelectComp.Item.Props
  }

  export const ItemIndicator = SelectItemIndicatorCss

  export namespace ItemIndicator {
    export type State = SelectComp.ItemIndicator.State
    export type Props = SelectComp.ItemIndicator.Props
  }

  export const ItemText = SelectItemTextCss

  export namespace ItemText {
    export type State = SelectComp.ItemText.State
    export type Props = SelectComp.ItemText.Props
  }

  export const Arrow = SelectArrowCss

  export namespace Arrow {
    export type State = SelectComp.Arrow.State
    export type Props = SelectComp.Arrow.Props
  }

  export const ScrollDownArrow = SelectScrollDownArrowCss

  export namespace ScrollDownArrow {
    export type State = SelectComp.ScrollDownArrow.State
    export type Props = SelectComp.ScrollDownArrow.Props
  }

  export const ScrollUpArrow = SelectScrollUpArrowCss

  export namespace ScrollUpArrow {
    export type State = SelectComp.ScrollUpArrow.State
    export type Props = SelectComp.ScrollUpArrow.Props
  }

  export const Group = SelectGroupCss

  export namespace Group {
    export type State = SelectComp.Group.State
    export type Props = SelectComp.Group.Props
  }

  export const GroupLabel = SelectGroupLabelCss

  export namespace GroupLabel {
    export type State = SelectComp.GroupLabel.State
    export type Props = SelectComp.GroupLabel.Props
  }

  export const Separator = SelectSeparatorCss

  export namespace Separator {
    export type Props = SelectComp.Separator.Props
    export type State = SelectComp.Separator.State
  }
}

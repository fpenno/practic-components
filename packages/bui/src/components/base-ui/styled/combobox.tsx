import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Combobox as ComboboxComp } from '@base-ui/react/combobox'

export const ComboboxRootCss = ComboboxComp.Root
export const ComboboxLabelCss = (props: ComboboxComp.Label.Props) => (
  <ComboboxComp.Label
    {...props}
    className={cn('ComboboxLabel', props.className)}
  />
)
export const ComboboxValueCss = ComboboxComp.Value
export const ComboboxInputCss = (props: ComboboxComp.Input.Props) => (
  <ComboboxComp.Input
    {...props}
    className={cn('ComboboxInput', props.className)}
  />
)
export const ComboboxInputGroupCss = (props: ComboboxComp.InputGroup.Props) => (
  <ComboboxComp.InputGroup
    {...props}
    className={cn('ComboboxInputGroup', props.className)}
  />
)
export const ComboboxTriggerCss = (props: ComboboxComp.Trigger.Props) => (
  <ComboboxComp.Trigger
    {...props}
    className={cn('ComboboxTrigger', props.className)}
  />
)
export const ComboboxListCss = (props: ComboboxComp.List.Props) => (
  <ComboboxComp.List
    {...props}
    className={cn('ComboboxList', props.className)}
  />
)
export const ComboboxStatusCss = (props: ComboboxComp.Status.Props) => (
  <ComboboxComp.Status
    {...props}
    className={cn('ComboboxStatus', props.className)}
  />
)
export const ComboboxPortalCss = (props: ComboboxComp.Portal.Props) => (
  <ComboboxComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('ComboboxPortal', props.className)}
  />
)
export const ComboboxBackdropCss = (props: ComboboxComp.Backdrop.Props) => (
  <ComboboxComp.Backdrop
    {...props}
    className={cn('ComboboxBackdrop', props.className)}
  />
)
export const ComboboxPositionerCss = (props: ComboboxComp.Positioner.Props) => (
  <ComboboxComp.Positioner
    {...props}
    className={cn('ComboboxPositioner', props.className)}
  />
)
export const ComboboxPopupCss = (props: ComboboxComp.Popup.Props) => (
  <ComboboxComp.Popup
    {...props}
    className={cn('ComboboxPopup', props.className)}
  />
)
export const ComboboxArrowCss = (props: ComboboxComp.Arrow.Props) => (
  <ComboboxComp.Arrow
    {...props}
    className={cn('ComboboxArrow', props.className)}
  />
)
export const ComboboxIconCss = (props: ComboboxComp.Icon.Props) => (
  <ComboboxComp.Icon
    {...props}
    className={cn('ComboboxIcon', props.className)}
  />
)
export const ComboboxGroupCss = (props: ComboboxComp.Group.Props) => (
  <ComboboxComp.Group
    {...props}
    className={cn('ComboboxGroup', props.className)}
  />
)
export const ComboboxGroupLabelCss = (props: ComboboxComp.GroupLabel.Props) => (
  <ComboboxComp.GroupLabel
    {...props}
    className={cn('ComboboxGroupLabel', props.className)}
  />
)
export const ComboboxItemCss = (props: ComboboxComp.Item.Props) => (
  <ComboboxComp.Item
    {...props}
    className={cn('ComboboxItem', props.className)}
  />
)
export const ComboboxItemIndicatorCss = (props: ComboboxComp.ItemIndicator.Props) => (
  <ComboboxComp.ItemIndicator
    {...props}
    className={cn('ComboboxItemIndicator', props.className)}
  />
)
export const ComboboxChipsCss = (props: ComboboxComp.Chips.Props) => (
  <ComboboxComp.Chips
    {...props}
    className={cn('ComboboxChips', props.className)}
  />
)
export const ComboboxChipCss = (props: ComboboxComp.Chip.Props) => (
  <ComboboxComp.Chip
    {...props}
    className={cn('ComboboxChip', props.className)}
  />
)
export const ComboboxChipRemoveCss = (props: ComboboxComp.ChipRemove.Props) => (
  <ComboboxComp.ChipRemove
    {...props}
    className={cn('ComboboxChipRemove', props.className)}
  />
)
export const ComboboxRowCss = (props: ComboboxComp.Row.Props) => (
  <ComboboxComp.Row
    {...props}
    className={cn('ComboboxRow', props.className)}
  />
)
export const ComboboxCollectionCss = ComboboxComp.Collection
export const ComboboxEmptyCss = (props: ComboboxComp.Empty.Props) => (
  <ComboboxComp.Empty
    {...props}
    className={cn('ComboboxEmpty', props.className)}
  />
)
export const ComboboxClearCss = (props: ComboboxComp.Clear.Props) => (
  <ComboboxComp.Clear
    {...props}
    className={cn('ComboboxClear', props.className)}
  />
)

export namespace Combobox {
  export const Root = ComboboxRootCss

  export namespace Root {
    export type Props<Value, Multiple extends boolean | undefined = false> = ComboboxComp.Root.Props<Value, Multiple>
    export type State = ComboboxComp.Root.State
    export type Actions = ComboboxComp.Root.Actions
    export type ChangeEventReason = ComboboxComp.Root.ChangeEventReason
    export type ChangeEventDetails = ComboboxComp.Root.ChangeEventDetails
    export type HighlightEventReason = ComboboxComp.Root.HighlightEventReason
    export type HighlightEventDetails = ComboboxComp.Root.HighlightEventDetails
  }

  export const Label = ComboboxLabelCss

  export namespace Label {
    export type State = ComboboxComp.Label.State
    export type Props = ComboboxComp.Label.Props
  }

  export const Value = ComboboxValueCss

  export namespace Value {
    export type State = ComboboxComp.Value.State
    export type Props = ComboboxComp.Value.Props
  }

  export const Input = ComboboxInputCss

  export namespace Input {
    export type State = ComboboxComp.Input.State
    export type Props = ComboboxComp.Input.Props
  }

  export const InputGroup = ComboboxInputGroupCss

  export namespace InputGroup {
    export type State = ComboboxComp.InputGroup.State
    export type Props = ComboboxComp.InputGroup.Props
  }

  export const Trigger = ComboboxTriggerCss

  export namespace Trigger {
    export type State = ComboboxComp.Trigger.State
    export type Props = ComboboxComp.Trigger.Props
  }

  export const List = ComboboxListCss

  export namespace List {
    export type State = ComboboxComp.List.State
    export type Props = ComboboxComp.List.Props
  }

  export const Status = ComboboxStatusCss

  export namespace Status {
    export type State = ComboboxComp.Status.State
    export type Props = ComboboxComp.Status.Props
  }

  export const Portal = ComboboxPortalCss

  export namespace Portal {
    export type State = ComboboxComp.Portal.State
    export type Props = ComboboxComp.Portal.Props
  }

  export const Backdrop = ComboboxBackdropCss

  export namespace Backdrop {
    export type Props = ComboboxComp.Backdrop.Props
    export type State = ComboboxComp.Backdrop.State
  }

  export const Positioner = ComboboxPositionerCss

  export namespace Positioner {
    export type State = ComboboxComp.Positioner.State
    export type Props = ComboboxComp.Positioner.Props
  }

  export const Popup = ComboboxPopupCss

  export namespace Popup {
    export type State = ComboboxComp.Popup.State
    export type Props = ComboboxComp.Popup.Props
  }

  export const Arrow = ComboboxArrowCss

  export namespace Arrow {
    export type State = ComboboxComp.Arrow.State
    export type Props = ComboboxComp.Arrow.Props
  }

  export const Icon = ComboboxIconCss

  export namespace Icon {
    export type State = ComboboxComp.Icon.State
    export type Props = ComboboxComp.Icon.Props
  }

  export const Group = ComboboxGroupCss

  export namespace Group {
    export type State = ComboboxComp.Group.State
    export type Props = ComboboxComp.Group.Props
  }

  export const GroupLabel = ComboboxGroupLabelCss

  export namespace GroupLabel {
    export type State = ComboboxComp.GroupLabel.State
    export type Props = ComboboxComp.GroupLabel.Props
  }

  export const Item = ComboboxItemCss

  export namespace Item {
    export type State = ComboboxComp.Item.State
    export type Props = ComboboxComp.Item.Props
  }

  export const ItemIndicator = ComboboxItemIndicatorCss

  export namespace ItemIndicator {
    export type Props = ComboboxComp.ItemIndicator.Props
    export type State = ComboboxComp.ItemIndicator.State
  }

  export const Chips = ComboboxChipsCss

  export namespace Chips {
    export type State = ComboboxComp.Chips.State
    export type Props = ComboboxComp.Chips.Props
  }

  export const Chip = ComboboxChipCss

  export namespace Chip {
    export type State = ComboboxComp.Chip.State
    export type Props = ComboboxComp.Chip.Props
  }

  export const ChipRemove = ComboboxChipRemoveCss

  export namespace ChipRemove {
    export type State = ComboboxComp.ChipRemove.State
    export type Props = ComboboxComp.ChipRemove.Props
  }

  export const Row = ComboboxRowCss

  export namespace Row {
    export type State = ComboboxComp.Row.State
    export type Props = ComboboxComp.Row.Props
  }

  export const Collection = ComboboxCollectionCss

  export namespace Collection {
    export type State = ComboboxComp.Collection.State
    export type Props = ComboboxComp.Collection.Props
  }

  export const Empty = ComboboxEmptyCss

  export namespace Empty {
    export type State = ComboboxComp.Empty.State
    export type Props = ComboboxComp.Empty.Props
  }

  export const Clear = ComboboxClearCss

  export namespace Clear {
    export type State = ComboboxComp.Clear.State
    export type Props = ComboboxComp.Clear.Props
  }

  export const Separator = ComboboxComp.Separator
  export const useFilter = ComboboxComp.useFilter
  export const useFilteredItems = ComboboxComp.useFilteredItems
}

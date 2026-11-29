import { usePortalContainer } from '@/components/base-ui/portal-container'
import { cn } from '@/lib/utils'
import { Autocomplete as AutocompleteComp } from '@base-ui/react/autocomplete'

export const AutocompleteRootCss = AutocompleteComp.Root
export const AutocompleteValueCss = AutocompleteComp.Value
export const AutocompleteTriggerCss = (props: AutocompleteComp.Trigger.Props) => (
  <AutocompleteComp.Trigger
    {...props}
    className={cn('AutocompleteTrigger', props.className)}
  />
)
export const AutocompleteInputCss = (props: AutocompleteComp.Input.Props) => (
  <AutocompleteComp.Input
    {...props}
    className={cn('AutocompleteInput', props.className)}
  />
)
export const AutocompleteInputGroupCss = (props: AutocompleteComp.InputGroup.Props) => (
  <AutocompleteComp.InputGroup
    {...props}
    className={cn('AutocompleteInputGroup', props.className)}
  />
)
export const AutocompleteIconCss = (props: AutocompleteComp.Icon.Props) => (
  <AutocompleteComp.Icon
    {...props}
    className={cn('AutocompleteIcon', props.className)}
  />
)
export const AutocompleteClearCss = (props: AutocompleteComp.Clear.Props) => (
  <AutocompleteComp.Clear
    {...props}
    className={cn('AutocompleteClear', props.className)}
  />
)
export const AutocompleteListCss = (props: AutocompleteComp.List.Props) => (
  <AutocompleteComp.List
    {...props}
    className={cn('AutocompleteList', props.className)}
  />
)
export const AutocompleteStatusCss = (props: AutocompleteComp.Status.Props) => (
  <AutocompleteComp.Status
    {...props}
    className={cn('AutocompleteStatus', props.className)}
  />
)
export const AutocompletePortalCss = (props: AutocompleteComp.Portal.Props) => (
  <AutocompleteComp.Portal
    {...props}
    container={usePortalContainer(props.container)}
    className={cn('AutocompletePortal', props.className)}
  />
)
export const AutocompleteBackdropCss = (props: AutocompleteComp.Backdrop.Props) => (
  <AutocompleteComp.Backdrop
    {...props}
    className={cn('AutocompleteBackdrop', props.className)}
  />
)
export const AutocompletePositionerCss = (props: AutocompleteComp.Positioner.Props) => (
  <AutocompleteComp.Positioner
    {...props}
    className={cn('AutocompletePositioner', props.className)}
  />
)
export const AutocompletePopupCss = (props: AutocompleteComp.Popup.Props) => (
  <AutocompleteComp.Popup
    {...props}
    className={cn('AutocompletePopup', props.className)}
  />
)
export const AutocompleteArrowCss = (props: AutocompleteComp.Arrow.Props) => (
  <AutocompleteComp.Arrow
    {...props}
    className={cn('AutocompleteArrow', props.className)}
  />
)
export const AutocompleteGroupCss = (props: AutocompleteComp.Group.Props) => (
  <AutocompleteComp.Group
    {...props}
    className={cn('AutocompleteGroup', props.className)}
  />
)
export const AutocompleteGroupLabelCss = (props: AutocompleteComp.GroupLabel.Props) => (
  <AutocompleteComp.GroupLabel
    {...props}
    className={cn('AutocompleteGroupLabel', props.className)}
  />
)
export const AutocompleteItemCss = (props: AutocompleteComp.Item.Props) => (
  <AutocompleteComp.Item
    {...props}
    className={cn('AutocompleteItem', props.className)}
  />
)
export const AutocompleteRowCss = (props: AutocompleteComp.Row.Props) => (
  <AutocompleteComp.Row
    {...props}
    className={cn('AutocompleteRow', props.className)}
  />
)
export const AutocompleteCollectionCss = AutocompleteComp.Collection
export const AutocompleteEmptyCss = (props: AutocompleteComp.Empty.Props) => (
  <AutocompleteComp.Empty
    {...props}
    className={cn('AutocompleteEmpty', props.className)}
  />
)
export const AutocompleteSeparatorCss = (props: AutocompleteComp.Separator.Props) => (
  <AutocompleteComp.Separator
    {...props}
    className={cn('AutocompleteSeparator', props.className)}
  />
)

export namespace Autocomplete {
  export const Root = AutocompleteRootCss

  export namespace Root {
    export type Props<ItemValue> = AutocompleteComp.Root.Props<ItemValue>
    export type State = AutocompleteComp.Root.State
    export type Actions = AutocompleteComp.Root.Actions
    export type ChangeEventReason = AutocompleteComp.Root.ChangeEventReason
    export type ChangeEventDetails = AutocompleteComp.Root.ChangeEventDetails
    export type HighlightEventReason = AutocompleteComp.Root.HighlightEventReason
    export type HighlightEventDetails = AutocompleteComp.Root.HighlightEventDetails
  }

  export const Value = AutocompleteValueCss

  export namespace Value {
    export type State = AutocompleteComp.Value.State
    export type Props = AutocompleteComp.Value.Props
  }

  export const Trigger = AutocompleteTriggerCss

  export namespace Trigger {
    export type State = AutocompleteComp.Trigger.State
    export type Props = AutocompleteComp.Trigger.Props
  }

  export const Input = AutocompleteInputCss

  export namespace Input {
    export type State = AutocompleteComp.Input.State
    export type Props = AutocompleteComp.Input.Props
  }

  export const InputGroup = AutocompleteInputGroupCss

  export namespace InputGroup {
    export type State = AutocompleteComp.InputGroup.State
    export type Props = AutocompleteComp.InputGroup.Props
  }

  export const Icon = AutocompleteIconCss

  export namespace Icon {
    export type State = AutocompleteComp.Icon.State
    export type Props = AutocompleteComp.Icon.Props
  }

  export const Clear = AutocompleteClearCss

  export namespace Clear {
    export type State = AutocompleteComp.Clear.State
    export type Props = AutocompleteComp.Clear.Props
  }

  export const List = AutocompleteListCss

  export namespace List {
    export type State = AutocompleteComp.List.State
    export type Props = AutocompleteComp.List.Props
  }

  export const Status = AutocompleteStatusCss

  export namespace Status {
    export type State = AutocompleteComp.Status.State
    export type Props = AutocompleteComp.Status.Props
  }

  export const Portal = AutocompletePortalCss

  export namespace Portal {
    export type State = AutocompleteComp.Portal.State
    export type Props = AutocompleteComp.Portal.Props
  }

  export const Backdrop = AutocompleteBackdropCss

  export namespace Backdrop {
    export type Props = AutocompleteComp.Backdrop.Props
    export type State = AutocompleteComp.Backdrop.State
  }

  export const Positioner = AutocompletePositionerCss

  export namespace Positioner {
    export type State = AutocompleteComp.Positioner.State
    export type Props = AutocompleteComp.Positioner.Props
  }

  export const Popup = AutocompletePopupCss

  export namespace Popup {
    export type State = AutocompleteComp.Popup.State
    export type Props = AutocompleteComp.Popup.Props
  }

  export const Arrow = AutocompleteArrowCss

  export namespace Arrow {
    export type State = AutocompleteComp.Arrow.State
    export type Props = AutocompleteComp.Arrow.Props
  }

  export const Group = AutocompleteGroupCss

  export namespace Group {
    export type State = AutocompleteComp.Group.State
    export type Props = AutocompleteComp.Group.Props
  }

  export const GroupLabel = AutocompleteGroupLabelCss

  export namespace GroupLabel {
    export type State = AutocompleteComp.GroupLabel.State
    export type Props = AutocompleteComp.GroupLabel.Props
  }

  export const Item = AutocompleteItemCss

  export namespace Item {
    export type State = AutocompleteComp.Item.State
    export type Props = AutocompleteComp.Item.Props
  }

  export const Row = AutocompleteRowCss

  export namespace Row {
    export type State = AutocompleteComp.Row.State
    export type Props = AutocompleteComp.Row.Props
  }

  export const Collection = AutocompleteCollectionCss

  export namespace Collection {
    export type State = AutocompleteComp.Collection.State
    export type Props = AutocompleteComp.Collection.Props
  }

  export const Empty = AutocompleteEmptyCss

  export namespace Empty {
    export type State = AutocompleteComp.Empty.State
    export type Props = AutocompleteComp.Empty.Props
  }

  export const Separator = AutocompleteSeparatorCss

  export namespace Separator {
    export type Props = AutocompleteComp.Separator.Props
    export type State = AutocompleteComp.Separator.State
  }

  export const useFilter = AutocompleteComp.useFilter
  export const useFilteredItems = AutocompleteComp.useFilteredItems
}

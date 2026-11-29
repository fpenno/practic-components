import { cn } from '@/lib/utils'
import { NumberField as NumberFieldComp } from '@base-ui/react/number-field'

export const NumberFieldRootCss = (props: NumberFieldComp.Root.Props) => (
  <NumberFieldComp.Root
    {...props}
    className={cn('NumberFieldRoot', props.className)}
  />
)
export const NumberFieldGroupCss = (props: NumberFieldComp.Group.Props) => (
  <NumberFieldComp.Group
    {...props}
    className={cn('NumberFieldGroup', props.className)}
  />
)
export const NumberFieldIncrementCss = (props: NumberFieldComp.Increment.Props) => (
  <NumberFieldComp.Increment
    {...props}
    className={cn('NumberFieldIncrement', props.className)}
  />
)
export const NumberFieldDecrementCss = (props: NumberFieldComp.Decrement.Props) => (
  <NumberFieldComp.Decrement
    {...props}
    className={cn('NumberFieldDecrement', props.className)}
  />
)
export const NumberFieldInputCss = (props: NumberFieldComp.Input.Props) => (
  <NumberFieldComp.Input
    {...props}
    className={cn('NumberFieldInput', props.className)}
  />
)
export const NumberFieldScrubAreaCss = (props: NumberFieldComp.ScrubArea.Props) => (
  <NumberFieldComp.ScrubArea
    {...props}
    className={cn('NumberFieldScrubArea', props.className)}
  />
)
export const NumberFieldScrubAreaCursorCss = (props: NumberFieldComp.ScrubAreaCursor.Props) => (
  <NumberFieldComp.ScrubAreaCursor
    {...props}
    className={cn('NumberFieldScrubAreaCursor', props.className)}
  />
)

export namespace NumberField {
  export const Root = NumberFieldRootCss

  export namespace Root {
    export type State = NumberFieldComp.Root.State
    export type Props = NumberFieldComp.Root.Props
    export type ChangeEventReason = NumberFieldComp.Root.ChangeEventReason
    export type ChangeEventDetails = NumberFieldComp.Root.ChangeEventDetails
    export type CommitEventReason = NumberFieldComp.Root.CommitEventReason
    export type CommitEventDetails = NumberFieldComp.Root.CommitEventDetails
  }

  export const Group = NumberFieldGroupCss

  export namespace Group {
    export type State = NumberFieldComp.Group.State
    export type Props = NumberFieldComp.Group.Props
  }

  export const Increment = NumberFieldIncrementCss

  export namespace Increment {
    export type State = NumberFieldComp.Increment.State
    export type Props = NumberFieldComp.Increment.Props
  }

  export const Decrement = NumberFieldDecrementCss

  export namespace Decrement {
    export type State = NumberFieldComp.Decrement.State
    export type Props = NumberFieldComp.Decrement.Props
  }

  export const Input = NumberFieldInputCss

  export namespace Input {
    export type State = NumberFieldComp.Input.State
    export type Props = NumberFieldComp.Input.Props
  }

  export const ScrubArea = NumberFieldScrubAreaCss

  export namespace ScrubArea {
    export type State = NumberFieldComp.ScrubArea.State
    export type Props = NumberFieldComp.ScrubArea.Props
  }

  export const ScrubAreaCursor = NumberFieldScrubAreaCursorCss

  export namespace ScrubAreaCursor {
    export type State = NumberFieldComp.ScrubAreaCursor.State
    export type Props = NumberFieldComp.ScrubAreaCursor.Props
  }
}

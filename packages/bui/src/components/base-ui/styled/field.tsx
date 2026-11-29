import { cn } from '@/lib/utils'
import { Field as FieldComp } from '@base-ui/react/field'

export const FieldRootCss = (props: FieldComp.Root.Props) => (
  <FieldComp.Root
    {...props}
    className={cn('FieldRoot', props.className)}
  />
)
export const FieldLabelCss = (props: FieldComp.Label.Props) => (
  <FieldComp.Label
    {...props}
    className={cn('FieldLabel', props.className)}
  />
)
export const FieldErrorCss = (props: FieldComp.Error.Props) => (
  <FieldComp.Error
    {...props}
    className={cn('FieldError', props.className)}
  />
)
export const FieldDescriptionCss = (props: FieldComp.Description.Props) => (
  <FieldComp.Description
    {...props}
    className={cn('FieldDescription', props.className)}
  />
)
export const FieldControlCss = (props: FieldComp.Control.Props) => (
  <FieldComp.Control
    {...props}
    className={cn('FieldControl', props.className)}
  />
)
export const FieldValidityCss = FieldComp.Validity
export const FieldItemCss = (props: FieldComp.Item.Props) => (
  <FieldComp.Item
    {...props}
    className={cn('FieldItem', props.className)}
  />
)

export namespace Field {
  export const Root = FieldRootCss

  export namespace Root {
    export type State = FieldComp.Root.State
    export type Props = FieldComp.Root.Props
    export type Actions = FieldComp.Root.Actions
  }

  export const Label = FieldLabelCss

  export namespace Label {
    export type State = FieldComp.Label.State
    export type Props = FieldComp.Label.Props
  }

  export const Error = FieldErrorCss

  export namespace Error {
    export type State = FieldComp.Error.State
    export type Props = FieldComp.Error.Props
  }

  export const Description = FieldDescriptionCss

  export namespace Description {
    export type State = FieldComp.Description.State
    export type Props = FieldComp.Description.Props
  }

  export const Control = FieldControlCss

  export namespace Control {
    export type State = FieldComp.Control.State
    export type Props = FieldComp.Control.Props
    export type ChangeEventReason = FieldComp.Control.ChangeEventReason
    export type ChangeEventDetails = FieldComp.Control.ChangeEventDetails
  }

  export const Validity = FieldValidityCss

  export namespace Validity {
    export type State = FieldComp.Validity.State
    export type Props = FieldComp.Validity.Props
  }

  export const Item = FieldItemCss

  export namespace Item {
    export type State = FieldComp.Item.State
    export type Props = FieldComp.Item.Props
  }
}

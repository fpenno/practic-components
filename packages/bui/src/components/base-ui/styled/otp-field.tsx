import { cn } from '@/lib/utils'
import { OTPField as OTPFieldComp } from '@base-ui/react/otp-field'

export const OTPFieldRootCss = (props: OTPFieldComp.Root.Props) => (
  <OTPFieldComp.Root
    {...props}
    className={cn('OTPFieldRoot', props.className)}
  />
)
export const OTPFieldInputCss = (props: OTPFieldComp.Input.Props) => (
  <OTPFieldComp.Input
    {...props}
    className={cn('OTPFieldInput', props.className)}
  />
)
export const OTPFieldSeparatorCss = (props: OTPFieldComp.Separator.Props) => (
  <OTPFieldComp.Separator
    {...props}
    className={cn('OTPFieldSeparator', props.className)}
  />
)

export namespace OTPField {
  export const Root = OTPFieldRootCss

  export namespace Root {
    export type State = OTPFieldComp.Root.State
    export type Props = OTPFieldComp.Root.Props
    export type ValidationType = OTPFieldComp.Root.ValidationType
    export type ChangeEventReason = OTPFieldComp.Root.ChangeEventReason
    export type ChangeEventDetails = OTPFieldComp.Root.ChangeEventDetails
    export type InvalidEventReason = OTPFieldComp.Root.InvalidEventReason
    export type InvalidEventDetails = OTPFieldComp.Root.InvalidEventDetails
    export type CompleteEventReason = OTPFieldComp.Root.CompleteEventReason
    export type CompleteEventDetails = OTPFieldComp.Root.CompleteEventDetails
  }

  export const Input = OTPFieldInputCss

  export namespace Input {
    export type State = OTPFieldComp.Input.State
    export type Props = OTPFieldComp.Input.Props
  }

  export const Separator = OTPFieldSeparatorCss

  export namespace Separator {
    export type Props = OTPFieldComp.Separator.Props
    export type State = OTPFieldComp.Separator.State
  }
}

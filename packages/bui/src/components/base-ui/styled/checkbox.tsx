import { cn } from '@/lib/utils'
import { Checkbox as CheckboxComp } from '@base-ui/react/checkbox'

export const CheckboxRootCss = (props: CheckboxComp.Root.Props) => (
  <CheckboxComp.Root
    {...props}
    className={cn('CheckboxRoot', props.className)}
  />
)
export const CheckboxIndicatorCss = (props: CheckboxComp.Indicator.Props) => (
  <CheckboxComp.Indicator
    {...props}
    className={cn('CheckboxIndicator', props.className)}
  />
)

export namespace Checkbox {
  export const Root = CheckboxRootCss

  export namespace Root {
    export type State = CheckboxComp.Root.State
    export type Props = CheckboxComp.Root.Props
    export type ChangeEventReason = CheckboxComp.Root.ChangeEventReason
    export type ChangeEventDetails = CheckboxComp.Root.ChangeEventDetails
  }

  export const Indicator = CheckboxIndicatorCss

  export namespace Indicator {
    export type State = CheckboxComp.Indicator.State
    export type Props = CheckboxComp.Indicator.Props
  }
}

import { cn } from '@/lib/utils'
import { CheckboxGroup as CheckboxGroupComp } from '@base-ui/react/checkbox-group'

export const CheckboxGroupCss = (props: CheckboxGroupComp.Props) => (
  <CheckboxGroupComp
    {...props}
    className={cn('CheckboxGroup', props.className)}
  />
)

export { CheckboxGroupCss as CheckboxGroup }

export namespace CheckboxGroup {
  export type State = CheckboxGroupComp.State
  export type Props = CheckboxGroupComp.Props
  export type ChangeEventReason = CheckboxGroupComp.ChangeEventReason
  export type ChangeEventDetails = CheckboxGroupComp.ChangeEventDetails
}

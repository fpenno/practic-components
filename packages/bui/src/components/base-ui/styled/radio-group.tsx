import { cn } from '@/lib/utils'
import { RadioGroup as RadioGroupComp } from '@base-ui/react/radio-group'

export const RadioGroupCss = (props: RadioGroupComp.Props) => (
  <RadioGroupComp
    {...props}
    className={cn('RadioGroup', props.className)}
  />
)

export { RadioGroupCss as RadioGroup }

export namespace RadioGroup {
  export type State = RadioGroupComp.State
  export type Props = RadioGroupComp.Props
  export type ChangeEventReason = RadioGroupComp.ChangeEventReason
  export type ChangeEventDetails = RadioGroupComp.ChangeEventDetails
}

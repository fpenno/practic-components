import { cn } from '@/lib/utils'
import { Input as InputComp } from '@base-ui/react/input'

export const InputCss = (props: InputComp.Props) => (
  <InputComp
    {...props}
    className={cn('Input', props.className)}
  />
)

export { InputCss as Input }

export namespace Input {
  export type Props = InputComp.Props
  export type State = InputComp.State
  export type ChangeEventReason = InputComp.ChangeEventReason
  export type ChangeEventDetails = InputComp.ChangeEventDetails
}

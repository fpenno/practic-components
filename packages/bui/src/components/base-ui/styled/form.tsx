import { cn } from '@/lib/utils'
import { Form as FormComp } from '@base-ui/react/form'

export const FormCss = (props: FormComp.Props) => (
  <FormComp
    {...props}
    className={cn('Form', props.className)}
  />
)

export { FormCss as Form }

export namespace Form {
  export type Props = FormComp.Props
  export type State = FormComp.State
  export type Actions = FormComp.Actions
  export type ValidationMode = FormComp.ValidationMode
  export type SubmitEventReason = FormComp.SubmitEventReason
  export type SubmitEventDetails = FormComp.SubmitEventDetails
  export type Values = FormComp.Values
}

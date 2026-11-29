import { Button, Form } from '@/components/base-ui/styled'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import { FormWidgetFields, type FormWidgetField } from './fieldset'

export type FormWidgetProps = Omit<Form.Props, 'children'> & {
  /** The fields, in order, each with overrides for its own parts. */
  fields: readonly FormWidgetField[]
  /** Wording of the form; its submit button says `Submit` unless given. */
  labels?: { submit?: Button.Props['children'] }
  /** Props for the submit button. */
  overrides?: WidgetOverrides<{ Submit: Button.Props }>
}

/**
 * Shows a form that validates its fields and submits their values by name. The form's own props, such as
 * `onFormSubmit` (which receives the values) and `errors`, pass through; any other arrangement composes the styled
 * `Form` and `Field` parts.
 *
 * @param props - Form props. `onFormSubmit`: Receives the values by field name once the form is valid; without it,
 * submitting only validates, rather than navigating away.
 */
export function FormWidget({ fields, labels = {}, overrides = {}, onFormSubmit = () => undefined, ...formProps }: FormWidgetProps) {
  const { submit = 'Submit' } = labels

  return (
    <Form
      {...formProps}
      onFormSubmit={onFormSubmit}
    >
      <FormWidgetFields fields={fields} />
      <Button {...widgetOverrideNoChildren<Button.Props>({ type: 'submit' }, overrides.propsSubmit)}>{submit}</Button>
    </Form>
  )
}

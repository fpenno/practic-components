import { Field, Fieldset } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements a field of a fieldset or form places, applied after its own (bui's `WidgetOverrides`). */
export type FormWidgetFieldOverrides = WidgetOverrides<{
  Label: Field.Label.Props
  Control: Field.Control.Props
  Description: Field.Description.Props
  Error: Field.Error.Props
}>

/** One field of a fieldset or form: its name, label, help, and the props of its parts, such as its control's `type`. */
export type FormWidgetField = Required<Pick<Field.Root.Props, 'name'>> &
  Omit<Field.Root.Props, 'children'> & {
    /** Visible label of the control. */
    label: NonNullable<Field.Label.Props['children']>
    /** Help shown below the control. */
    description?: Field.Description.Props['children']
    /** Props for the label, the control (such as `type`, `required`, `placeholder`), the description and the error. */
    overrides?: FormWidgetFieldOverrides
  }

/**
 * Renders the fields of a fieldset or form, each with its label, control, help and validation message.
 *
 * @param props - Fields props.
 * @param props.fields - The fields, in order.
 */
export function FormWidgetFields({ fields }: { fields: readonly FormWidgetField[] }) {
  return fields.map(({ label, description, overrides = {}, ...rootProps }) => (
    <Field.Root
      key={rootProps.name}
      {...rootProps}
    >
      <Field.Label {...widgetOverrideNoChildren<Field.Label.Props>({}, overrides.propsLabel)}>{label}</Field.Label>
      <Field.Control {...widgetOverride<Field.Control.Props>({}, overrides.propsControl)} />
      {description !== undefined && (
        <Field.Description {...widgetOverrideNoChildren<Field.Description.Props>({}, overrides.propsDescription)}>{description}</Field.Description>
      )}
      <Field.Error {...widgetOverride<Field.Error.Props>({}, overrides.propsError)} />
    </Field.Root>
  ))
}

export type FieldsetWidgetProps = Omit<Fieldset.Root.Props, 'children'> & {
  /** Caption of the group, such as `Billing details`. */
  legend: Fieldset.Legend.Props['children']
  /** The fields, in order, each with overrides for its own parts. */
  fields: readonly FormWidgetField[]
  /** Props for the legend. */
  overrides?: WidgetOverrides<{ Legend: Fieldset.Legend.Props }>
}

/**
 * Shows a captioned group of fields. The root's own props, such as `disabled`, pass through; any other arrangement
 * composes the styled `Fieldset` and `Field` parts.
 *
 * @param props - Fieldset props.
 */
export function FieldsetWidget({ legend, fields, overrides = {}, ...rootProps }: FieldsetWidgetProps) {
  return (
    <Fieldset.Root {...rootProps}>
      <Fieldset.Legend {...widgetOverrideNoChildren<Fieldset.Legend.Props>({}, overrides.propsLegend)}>{legend}</Fieldset.Legend>
      <FormWidgetFields fields={fields} />
    </Fieldset.Root>
  )
}

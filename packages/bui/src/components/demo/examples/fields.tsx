import { Field } from '@/components/base-ui/styled'
import { FieldWidget } from '@/widgets/core/field'
import { storeKey } from './demo-data'

/**
 * Show a field composed from its parts, in an order the preset doesn't place: the error above the description, its
 * text kept like the preset's, and checked when the field is left.
 */
export function FieldComposedExample() {
  return (
    <FieldWidget.Root
      name='code'
      validationMode='onBlur'
      data-key={storeKey}
      data-attr='field-composed'
    >
      <Field.Label>Invite code</Field.Label>
      <FieldWidget.Control
        required
        placeholder='ABC-123'
      />
      <Field.Error match='valueMissing'>Enter the code from your invitation.</Field.Error>
      <Field.Description>Printed on the invitation you received.</Field.Description>
    </FieldWidget.Root>
  )
}

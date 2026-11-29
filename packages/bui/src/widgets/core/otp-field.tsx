import { OTPField } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { Fragment, useId } from 'react'
import type { PersistedWidgetProps } from './widget-props'

export type OTPFieldWidgetProps = PersistedWidgetProps<OTPField.Root.Props, string, 'value' | 'defaultValue' | 'length'> &
  Partial<Pick<OTPField.Root.Props, 'length'>> & {
    /** Slot a separator is drawn before; half the length when it is even, unless given, and `false` for none. */
    separatorAt?: number | false
    /**
     * What each slot after the first is called, from its position (counting from 1) and the length; `Character 2 of 6`
     * unless given. The first, which a pasted code fills, is called by the group's `aria-label`.
     */
    labels?: {
      slot?: (position: number, length: number) => NonNullable<OTPField.Input.Props['aria-label']>
    }
  }

/**
 * Shows a one-time code field, six slots unless `length` says otherwise, whose value can persist. The root's own
 * props, such as `length` and `validationType`, pass through.
 *
 * @param props - One-time code field props. `length`: Number of slots; 6 by default, the most common code length.
 * `aria-label`: Accessible name of the group; `Verification code` by default. `initialValue`: Code shown until one is stored; empty
 * by default. `data-attr`: Attribute the code persists under; without it, the code stays local. `onValueChange`: Called
 * after each change is stored.
 */
export function OTPFieldWidget({
  length = 6,
  separatorAt = length % 2 === 0 ? length / 2 : false,
  labels = {},
  'aria-label': ariaLabel = 'Verification code',
  initialValue = '',
  'data-key': key,
  'data-attr': attr,
  onValueChange,
  ...rootProps
}: OTPFieldWidgetProps) {
  const slotName: NonNullable<NonNullable<OTPFieldWidgetProps['labels']>['slot']> =
    labels.slot ?? ((position, slots) => `Character ${position} of ${slots}`)
  // the first input's name, in an element of its own: Base UI gives the root's `id` to that input, for a `<label>`
  const firstSlotLabelId = useId()
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <OTPField.Root
          {...rootProps}
          aria-label={ariaLabel}
          length={length}
          value={value}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {Array.from({ length }, (_, slot) => (
            <Fragment key={slot}>
              {slot === separatorAt && <OTPField.Separator />}
              {/* every input needs a name of its own (WCAG 4.1.2): Base UI names the first, the one a pasted code fills, by
                  the field's label and ignores its `aria-label`, so it is labelled by the group's name; the others by position */}
              {slot === 0 ? (
                <>
                  <span
                    id={firstSlotLabelId}
                    hidden
                  >
                    {ariaLabel}
                  </span>
                  <OTPField.Input aria-labelledby={firstSlotLabelId} />
                </>
              ) : (
                <OTPField.Input aria-label={slotName(slot + 1, length)} />
              )}
            </Fragment>
          ))}
        </OTPField.Root>
      )}
    </Persist.Root>
  )
}

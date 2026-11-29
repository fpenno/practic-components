import { Radio } from '@practic/bui'
import { NumberFieldWidget, OTPFieldWidget, RadioGroupWidget } from '@practic/bui/widgets'
import { useState } from 'react'

type Plan = 'free' | 'team'

const plans: { value: Plan; label: string }[] = [
  { value: 'free', label: 'Free' },
  { value: 'team', label: 'Team, per seat' },
]

/**
 * The README's core widgets example: widgets reused far from their showcase, with their own range, wording, length, and typed radios composed as parts.
 */
export function SignUp() {
  const [plan, setPlan] = useState<Plan | null>(null)

  return (
    <>
      <NumberFieldWidget
        label='Age'
        min={18}
        max={120}
        initialValue={30}
        labels={{ decrement: 'less', increment: 'more' }}
        data-key='sign-up'
        data-attr='age'
      />
      <OTPFieldWidget
        aria-label='PIN'
        length={4}
      />
      <RadioGroupWidget.Root<Plan>
        aria-label='Plan'
        data-key='sign-up'
        data-attr='plan'
        onValueChange={(next) => setPlan(next)}
      >
        {plans.map(({ value, label }) => (
          <label key={value}>
            <RadioGroupWidget.Radio value={value}>
              <Radio.Indicator />
            </RadioGroupWidget.Radio>
            {label}
          </label>
        ))}
      </RadioGroupWidget.Root>
      <p>Plan: {plan ?? 'none chosen'}</p>
    </>
  )
}

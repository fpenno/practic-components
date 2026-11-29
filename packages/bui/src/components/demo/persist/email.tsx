import { Persist } from '@practic/persist'
import { Input } from '@practic/bui'

/**
 * The README's quick start: a text field whose value survives reloads.
 */
export function Email() {
  return (
    <Persist.Root
      data-key='my-app'
      data-attr='email'
      initialValue=''
    >
      {({ value, setValue }) => (
        <Input
          aria-label='Email'
          placeholder='you@example.com'
          value={value}
          onValueChange={(next) => setValue(next)}
        />
      )}
    </Persist.Root>
  )
}

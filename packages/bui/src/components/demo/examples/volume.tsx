import { Slider } from '@practic/bui'
import { Persist } from '@practic/bui/persist'

/**
 * The README's `Persist.Root` example: a slider whose value survives reloads.
 */
export function Volume() {
  return (
    <Persist.Root
      data-key='my-app'
      data-attr='volume'
      initialValue={50}
    >
      {({ value, setValue }) => (
        <Slider.Root
          value={value}
          onValueChange={(next) => setValue(next)}
        >
          <Slider.Control>
            <Slider.Track>
              <Slider.Indicator />
              <Slider.Thumb aria-label='Volume' />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
      )}
    </Persist.Root>
  )
}

import { Autocomplete } from '@/components/base-ui/styled'
import type { CSSProperties } from 'react'

export type SuggestInputProps = {
  /** Accessible name of the input. */
  'aria-label': string
  /** Text as typed. */
  value: string
  /** Values offered while typing; any other text is accepted too. */
  suggestions: readonly string[]
  /** Receives the text on every change, and the suggestion picked. */
  onValueChange: (value: string) => void
  /** Shown while the input is empty. */
  placeholder?: string
  /** Style of the input, such as its width or font. */
  style?: CSSProperties
}

/**
 * A text input that suggests values as you type, such as a property's keywords, while accepting any text. Suggestions
 * open in the theme's popup rather than the browser's own list.
 *
 * @param props - Input properties.
 */
export function SuggestInput({ value, suggestions, onValueChange, placeholder, style, ...props }: SuggestInputProps) {
  return (
    <Autocomplete.Root
      items={suggestions}
      // long lists, such as every CSS property, narrow as you type rather than rendering whole
      limit={50}
      value={value}
      onValueChange={onValueChange}
    >
      <Autocomplete.Input
        aria-label={props['aria-label']}
        placeholder={placeholder}
        style={{ minWidth: 0, ...style }}
      />
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4}>
          <Autocomplete.Popup>
            <Autocomplete.List>
              {(item: string) => (
                <Autocomplete.Item
                  key={item}
                  value={item}
                >
                  {item}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}

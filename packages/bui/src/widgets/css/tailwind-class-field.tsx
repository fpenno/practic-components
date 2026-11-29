import { Button, Input } from '@/components/base-ui/styled'
import { Suspense, use, useMemo, useState } from 'react'
import { styleCode, styleNote, styleStack } from './styles'

/** The utilities and variants a Tailwind setup knows, used to suggest and check classes. */
export type TailwindClasses = { classes: readonly string[]; variants: readonly string[] }

/** Loads the classes once; the same promise should be returned on every call. */
export type TailwindListClasses = () => Promise<TailwindClasses>

/**
 * Splits a class into its variants and utility, such as `hover` and `bg-red-500` for `hover:bg-red-500`.
 *
 * @param token - One class as written.
 */
const splitClass = (token: string) => {
  const parts = token.split(':')
  const utility = parts.pop() ?? ''
  return { variants: parts, utility: utility.replace(/^!|!$/g, '') }
}

/**
 * Suggests completions for the class being typed and lists classes Tailwind does not know, so mistakes show before the
 * compiler rejects them. Arbitrary values (`[…]`) and named groups (`/name`) are not checked.
 *
 * @param props - Hint props.
 * @param props.promise - Classes being loaded.
 * @param props.value - Classes as typed.
 * @param props.focused - Whether the field has focus, which shows suggestions.
 * @param props.onPick - Replaces the classes with a completed version.
 */
function TailwindHints({
  promise,
  value,
  focused,
  onPick,
}: {
  promise: Promise<TailwindClasses>
  value: string
  focused: boolean
  onPick: (value: string) => void
}) {
  const { classes, variants } = use(promise)
  // tens of thousands of classes, checked on every keystroke
  const known = useMemo(() => new Set(classes), [classes])
  const knownVariants = useMemo(() => new Set(variants), [variants])

  const tokens = value.split(/\s+/).filter(Boolean)
  const isKnown = (token: string) => {
    if (/[[/]/.test(token)) return true
    const { variants: tokenVariants, utility } = splitClass(token)
    return (
      known.has(utility) && tokenVariants.every((variant) => knownVariants.has(variant) || variants.some((name) => variant.startsWith(`${name}-`)))
    )
  }
  const typing = value.endsWith(' ') ? '' : (tokens.at(-1) ?? '')
  // the class being typed is checked once the field moves past it
  const unknown = tokens.filter((token, index) => !isKnown(token) && !(focused && index === tokens.length - 1 && token === typing))

  const { utility } = splitClass(typing)
  const prefix = typing.slice(0, typing.length - utility.length)
  const suggestions = focused && utility ? classes.filter((name) => name.startsWith(utility) && name !== utility).slice(0, 12) : []

  return (
    <>
      {suggestions.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              style={styleCode}
              // keeps focus in the field, so typing continues after picking
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(`${value.slice(0, value.length - typing.length)}${prefix}${suggestion} `)}
            >
              {prefix}
              {suggestion}
            </Button>
          ))}
        </div>
      )}
      {unknown.length > 0 && (
        <p style={{ ...styleNote, opacity: 1, color: 'light-dark(#b45309, #fcd34d)' }}>Unknown to Tailwind: {unknown.join(' ')}</p>
      )}
    </>
  )
}

/**
 * A text field for Tailwind classes that suggests completions and flags unknown classes once the class list loads,
 * which starts the first time the field gets focus. `tailwindListClasses` from `@practic/bui/tailwind` loads them from
 * Tailwind itself.
 *
 * @param props - Field props.
 * @param props.value - Classes as typed.
 * @param props.onValueChange - Applies new classes.
 * @param props.listClasses - Loads the known classes; without it, the field is plain text.
 */
export function TailwindClassField({
  value,
  onValueChange,
  listClasses,
}: {
  value: string
  onValueChange: (value: string) => void
  listClasses?: TailwindListClasses
}) {
  const [promise, setPromise] = useState<Promise<TailwindClasses>>()
  const [focused, setFocused] = useState(false)

  return (
    <div style={{ ...styleStack, gap: '0.25rem' }}>
      <Input
        aria-label='Tailwind classes'
        style={styleCode}
        placeholder='Tailwind classes, e.g. px-3 hover:bg-black/5 dark:hover:bg-white/10'
        value={value}
        onValueChange={onValueChange}
        onFocus={() => {
          setFocused(true)
          if (listClasses && !promise) setPromise(listClasses())
        }}
        onBlur={() => setFocused(false)}
      />
      {promise && (
        <Suspense fallback={<p style={styleNote}>Loading Tailwind classes…</p>}>
          <TailwindHints
            promise={promise}
            value={value}
            focused={focused}
            onPick={onValueChange}
          />
        </Suspense>
      )}
    </div>
  )
}

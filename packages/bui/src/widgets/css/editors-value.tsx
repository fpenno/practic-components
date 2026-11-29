import { Button, Fieldset, Input, NumberField, Slider, Toggle } from '@/components/base-ui/styled'
import { colorNotations, colorDetectNotation, colorFormat, type ColorNotation, type Rgba } from '@/lib/color-convert'
import { cssValueParseDimension, type CssValueTypes, type CssValuePropertyInfo } from '@/lib/css-value-types'
import { numberFormat } from '@/lib/number'
import { CtrlSelectValue } from '@/widgets/controls/select-value'
import { useState } from 'react'
import { styleCode, styleGrow, styleNote, styleRow, styleStack } from './styles'

export type EditorValueProps = {
  /** CSS property the value belongs to. */
  property: string
  /** Value as written. */
  value: string
  /** Applies a new value; returns `false` when it was refused. */
  onValueChange: (value: string) => boolean
  /** What the property accepts, or `undefined` for custom properties. */
  info: CssValuePropertyInfo | undefined
  types: CssValueTypes
}

export type DimensionKind = 'length' | 'percentage' | 'number' | 'integer' | 'angle' | 'time'

// the units offered per kind; CSS has more, and a value using another one keeps it as an extra option
const unitsByKind: Record<DimensionKind, string[]> = {
  length: ['px', 'rem', 'em', 'vh', 'vw', 'vmin', 'vmax', 'ch', 'ex', 'lh', 'cm', 'mm', 'in', 'pt'],
  percentage: ['%'],
  number: [''],
  integer: [''],
  angle: ['deg', 'turn', 'rad', 'grad'],
  time: ['ms', 's'],
}

// slider ends that suit each unit when the syntax gives no maximum
const sliderMax: Record<string, number> = {
  px: 200,
  rem: 12,
  em: 12,
  vh: 100,
  vw: 100,
  vmin: 100,
  vmax: 100,
  ch: 80,
  ex: 40,
  lh: 10,
  cm: 20,
  mm: 200,
  in: 8,
  pt: 144,
  '%': 100,
  deg: 360,
  turn: 1,
  rad: 6.2832,
  grad: 400,
  ms: 2000,
  s: 2,
}

// numbers are written as CSS reads them: no grouping separators, and no more precision than a value needs
const numberFieldFormat: Intl.NumberFormatOptions = { useGrouping: false, maximumFractionDigits: 4 }

/**
 * Edits a number with a slider over a range, for values such as an opacity or a mix amount.
 *
 * @param props - Slider props.
 * @param props.label - Accessible name of the thumb.
 * @param props.value - Current number.
 * @param props.min - Smallest value.
 * @param props.max - Largest value.
 * @param props.step - Increment.
 * @param props.onValueChange - Receives each new number.
 */
export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onValueChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onValueChange: (value: number) => void
}) {
  return (
    <Slider.Root
      value={value}
      min={min}
      max={max}
      step={step}
      // only the number: Base UI also passes event details, which a callback with an optional second parameter would take
      onValueChange={(next) => onValueChange(next)}
      style={styleGrow}
    >
      {/* fills the room its row leaves, whatever width the theme gives standalone sliders */}
      <Slider.Control style={{ width: '100%' }}>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb aria-label={label} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  )
}

/**
 * Edits a number with an optional unit through a slider, a number field, and a unit select. Ranges come from the
 * property's syntax when it has them, such as `font-weight`'s 1 to 1000; otherwise the slider spans a span that suits
 * the unit and grows to include the current value.
 *
 * @param props - Value editing props.
 */
export function EditorDimension({
  kind,
  value,
  onValueChange,
  info,
  compact = false,
  label,
}: Omit<EditorValueProps, 'property' | 'types'> & {
  /** Kind being edited; lengths and percentages offer each other's units when the property takes both. */
  kind: DimensionKind
  /** Leaves out the slider, for fields that sit side by side, such as a shadow's offsets. */
  compact?: boolean
  /** Names the fields for assistive technology when several editors share a panel. */
  label?: string
}) {
  const pairsWithPercentage = kind === 'length' || kind === 'percentage'
  const kinds: DimensionKind[] = pairsWithPercentage
    ? // the requested kind's units come first, so a new percentage starts in `%`
      ([kind, kind === 'length' ? 'percentage' : 'length'] as const).filter((option) => option === kind || !info || info.kinds.includes(option))
    : [kind]
  const units = kinds.flatMap((option) => unitsByKind[option])
  const parsed = cssValueParseDimension(value)
  const unit = parsed && (units.includes(parsed.unit) || parsed.unit !== '') ? parsed.unit : (units[0] ?? '')
  const number = parsed?.number ?? 0
  const unitKind = kinds.find((option) => unitsByKind[option].includes(unit)) ?? kind
  const range = info?.ranges[unitKind]

  const integer = kind === 'integer'
  const defaultMax =
    unit === '' ? (integer ? Math.max(10, Math.abs(number) * 2) : number <= 1 ? 1 : Math.max(10, number * 2)) : (sliderMax[unit] ?? 100)
  const max = Math.max(range?.max ?? defaultMax, number)
  // lengths such as margins may be negative, unless the syntax says otherwise
  const min = Math.min(range?.min ?? (kind === 'length' ? -max : 0), number)
  const step = integer ? 1 : max - min <= 24 ? 0.05 : 1

  /**
   * Writes the number with a unit.
   *
   * @param next - New number.
   * @param nextUnit - Unit to write it with.
   */
  const write = (next: number, nextUnit = unit) => {
    if (Number.isFinite(next)) onValueChange(`${numberFormat(integer ? Math.round(next) : next, 4)}${nextUnit}`)
  }

  return (
    <div style={styleRow}>
      {!compact && (
        <RangeSlider
          label={label ? `${label} amount` : 'Amount'}
          value={number}
          min={min}
          max={max}
          step={step}
          onValueChange={write}
        />
      )}
      <NumberField.Root
        value={number}
        step={step}
        format={numberFieldFormat}
        onValueChange={(next) => {
          if (next !== null) write(next)
        }}
        style={compact ? styleGrow : { width: '5rem', flexShrink: 0 }}
      >
        <NumberField.Input
          aria-label={label ?? 'Number'}
          style={{ ...styleCode, width: '100%' }}
        />
      </NumberField.Root>
      {units.length > 1 || unit !== units[0] ? (
        <CtrlSelectValue
          aria-label={label ? `${label} unit` : 'Unit'}
          value={unit}
          values={units.includes(unit) ? units : [unit, ...units]}
          onValueChange={(nextUnit) => write(number, nextUnit)}
          overrides={{ propsTrigger: { style: { ...styleCode, flexShrink: 0 } } }}
        />
      ) : (
        <span style={styleCode}>{unit}</span>
      )}
    </div>
  )
}

/**
 * Picks one of the property's keywords, offering only those the browser supports, since the syntax describes the
 * latest specifications.
 *
 * @param props - Value editing props.
 */
export function EditorKeyword({ property, value, onValueChange, info }: EditorValueProps) {
  const keywords = (info?.keywords ?? []).filter((keyword) => CSS.supports(property, keyword))
  if (keywords.length === 0) return null

  return (
    <CtrlSelectValue
      aria-label='Keyword'
      value={keywords.find((keyword) => keyword === value.trim()) ?? null}
      values={keywords}
      placeholder='Choose a keyword…'
      onValueChange={onValueChange}
    />
  )
}

let colorCanvas: CanvasRenderingContext2D | null | undefined

/**
 * Resolves any colour the browser understands, including `var()`, `currentColor`, `oklch()`, and `color-mix()`, to sRGB
 * channels: the page computes the colour, and a one-pixel canvas converts it, clipping colours outside sRGB.
 *
 * @param value - Colour as written.
 * @returns Red, green, and blue from 0 to 255 and alpha from 0 to 1, or `undefined` when it is not a colour.
 */
function toRgba(value: string) {
  const probe = document.createElement('span')
  probe.style.color = value
  if (!probe.style.color) return undefined

  document.body.append(probe)
  const computed = getComputedStyle(probe).color
  probe.remove()

  if (colorCanvas === undefined) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    colorCanvas = canvas.getContext('2d', { willReadFrequently: true })
  }
  if (!colorCanvas) return undefined

  colorCanvas.clearRect(0, 0, 1, 1)
  colorCanvas.fillStyle = computed
  colorCanvas.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0, a = 0] = colorCanvas.getImageData(0, 0, 1, 1).data
  return { r, g, b, a: Math.round((a / 255) * 100) / 100 }
}

// `color-mix(in <space>, <color> <percentage>%, <color>)`, for colours written without commas inside them
const colorMixPattern = /^color-mix\(\s*in\s+([\w-]+)\s*,\s*(.+?)\s+(\d+(?:\.\d+)?)%\s*,\s*(.+)\)$/i

/**
 * Mixes two colours into a new one with `color-mix()`. It reads the mix from the value on every render, so it always
 * shows what the rule holds; any other colour can be turned into a mix as its first colour.
 *
 * @param props - Value editing props.
 */
function ColorMixer({ value, onValueChange, types }: EditorValueProps) {
  const text = value.trim()
  const match = colorMixPattern.exec(text)

  if (!match?.[1] || !match[2] || !match[3] || !match[4]) {
    if (/^color-mix\(/i.test(text)) return <p style={styleNote}>This mix has colours with commas inside them; edit it as text.</p>

    return (
      <div style={{ ...styleStack, justifyItems: 'start' }}>
        <Button onClick={() => onValueChange(`color-mix(in oklab, ${text || 'currentColor'} 50%, transparent)`)}>Mix with another colour</Button>
        <p style={styleNote}>Turns this colour into a blend of it and a second colour, written as color-mix().</p>
      </div>
    )
  }

  const mix = { space: match[1], first: match[2], amount: Number(match[3]), second: match[4] }
  const spaces = [...types.getTypeKeywords('rectangular-color-space'), ...types.getTypeKeywords('polar-color-space')]

  /**
   * Writes the mix with some parts changed.
   *
   * @param part - Parts to change.
   */
  const write = (part: Partial<typeof mix>) => {
    const next = { ...mix, ...part }
    return onValueChange(`color-mix(in ${next.space}, ${next.first} ${next.amount}%, ${next.second})`)
  }

  return (
    <Fieldset.Root style={styleStack}>
      <Fieldset.Legend>Mix of two colours</Fieldset.Legend>
      <p style={styleNote}>
        The colour is {mix.amount}% of the first and {100 - mix.amount}% of the second, blended in {mix.space}.
      </p>
      <Input
        aria-label='First colour'
        style={styleCode}
        value={mix.first}
        onValueChange={(first) => write({ first })}
      />
      <div style={styleRow}>
        <RangeSlider
          label='Amount of the first colour'
          value={mix.amount}
          min={0}
          max={100}
          onValueChange={(amount) => write({ amount })}
        />
        <span style={{ ...styleCode, width: '2.5rem', textAlign: 'end' }}>{mix.amount}%</span>
      </div>
      <Input
        aria-label='Second colour'
        style={styleCode}
        value={mix.second}
        onValueChange={(second) => write({ second })}
      />
      <div style={styleRow}>
        <span>Blend in</span>
        <CtrlSelectValue
          aria-label='Blend in'
          value={mix.space}
          values={spaces}
          onValueChange={(space) => write({ space })}
          overrides={{ propsTrigger: { style: styleGrow } }}
        />
      </div>
      <p style={styleNote}>The colour space the two colours are blended in; it changes the in-between colour, not how the value is written.</p>
      <Button
        style={{ justifySelf: 'start' }}
        onClick={() => onValueChange(mix.first)}
      >
        Stop mixing, keep the first colour
      </Button>
    </Fieldset.Root>
  )
}

/**
 * Edits a colour with the native picker and an opacity slider, colour keywords, and a mixer. The picker works in sRGB;
 * picked colours are written in the chosen notation (hex, `rgb()`, `hsl()`, `hwb()`, `oklab()`, or `oklch()`), which
 * starts as the one the value already uses.
 *
 * @param props - Value editing props.
 */
export function EditorColor(props: EditorValueProps) {
  const { value, onValueChange, types } = props
  const rgba = toRgba(value) ?? { r: 0, g: 0, b: 0, a: 1 }
  const hex = colorFormat({ ...rgba, a: 1 }, 'hex')
  const [notation, setNotation] = useState<ColorNotation>(() => colorDetectNotation(value) ?? 'hex')

  /**
   * Writes a colour in the chosen notation.
   *
   * @param next - Colour to write.
   * @param nextNotation - Notation to write it in.
   */
  const write = (next: Rgba, nextNotation = notation) => onValueChange(colorFormat(next, nextNotation))

  /**
   * Reads the native picker's `#rrggbb`, keeping the current opacity.
   *
   * @param pickedHex - Colour from the picker.
   */
  const fromPicker = (pickedHex: string): Rgba => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => Number.parseInt(pickedHex.slice(start, start + 2), 16))
    return { r, g, b, a: rgba.a }
  }

  return (
    <div style={styleStack}>
      <div style={styleRow}>
        {/* the browser's own picker: no theme part covers a colour well, and it offers the system's eyedropper */}
        <input
          type='color'
          aria-label='Colour'
          style={{ width: '2.5rem', height: '1.75rem', padding: 0, border: 0, background: 'none', cursor: 'pointer', flexShrink: 0 }}
          value={hex}
          onChange={(event) => write(fromPicker(event.currentTarget.value))}
        />
        <RangeSlider
          label='Opacity'
          value={rgba.a}
          min={0}
          max={1}
          step={0.01}
          onValueChange={(a) => write({ ...rgba, a })}
        />
        <span style={{ ...styleCode, width: '2.5rem', textAlign: 'end' }}>{Math.round(rgba.a * 100)}%</span>
        <CtrlSelectValue
          aria-label='Notation'
          value={notation}
          values={colorNotations}
          onValueChange={(option) => {
            const next = colorNotations.find((candidate) => candidate === option)
            if (!next) return
            setNotation(next)
            write(rgba, next)
          }}
          overrides={{ propsTrigger: { style: { ...styleCode, flexShrink: 0 } } }}
        />
      </div>

      <div style={{ ...styleRow, flexWrap: 'wrap', gap: '0.25rem' }}>
        {['currentColor', 'transparent'].map((keyword) => (
          <Toggle
            key={keyword}
            pressed={value.trim() === keyword}
            onPressedChange={() => onValueChange(keyword)}
          >
            {keyword}
          </Toggle>
        ))}
      </div>

      <div style={{ ...styleRow, gap: '0.25rem' }}>
        {[
          { label: 'System colour…', names: types.getTypeKeywords('system-color') },
          { label: 'Named colour…', names: types.getTypeKeywords('named-color') },
        ].map(({ label, names }) => (
          <CtrlSelectValue
            key={label}
            aria-label={label}
            value={null}
            values={names}
            placeholder={label}
            onValueChange={onValueChange}
            overrides={{ propsTrigger: { style: styleGrow } }}
          />
        ))}
      </div>

      <ColorMixer {...props} />
    </div>
  )
}

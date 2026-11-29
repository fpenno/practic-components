import { Button, Checkbox, Collapsible, Fieldset, Input, NumberField, Toggle } from '@/components/base-ui/styled'
import { cssValueGetLineStyleType, cssValueParseDimension, cssValueSplit } from '@/lib/css-value-types'
import { SuggestInput } from '@/widgets/controls/suggest-input'
import { CtrlSelectValue } from '@/widgets/controls/select-value'
import { useState, type PointerEvent, type ReactNode } from 'react'
import { styleCode, styleGrow, styleNote, styleRow, styleStack } from './styles'
import { EditorColor, EditorDimension, EditorKeyword, type EditorValueProps } from './editors-value'

const startStyle = { justifySelf: 'start' }

/**
 * Groups the parts of one item of a list value, such as a shadow layer or a gradient stop, under a legend.
 *
 * @param props - Group props.
 * @param props.legend - Names the item, such as `Layer 1`.
 * @param props.children - The item's editors.
 */
function ItemFieldset({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <Fieldset.Root style={styleStack}>
      <Fieldset.Legend>{legend}</Fieldset.Legend>
      {children}
    </Fieldset.Root>
  )
}

/**
 * Shows a colour as a line that expands into its editor, so lists of colours stay short.
 *
 * @param props - Value editing props for the colour.
 */
function CollapsedColor({
  fallback,
  ...props
}: EditorValueProps & {
  /** Shown when no colour is written, such as `(current colour)`. */
  fallback: string
}) {
  return (
    <Collapsible.Root>
      <Collapsible.Trigger>Colour: {props.value || fallback}</Collapsible.Trigger>
      <Collapsible.Panel>
        <div style={{ paddingTop: '0.5rem' }}>
          <EditorColor {...props} />
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}

/**
 * Writes four sides in the shortest form CSS reads back the same way.
 *
 * @param sides - Top, right, bottom, and left (or the corners, clockwise from the top left).
 */
const joinSides = ([top = '', right = top, bottom = top, left = right]: string[]) => {
  if (top === right && top === bottom && top === left) return top
  if (top === bottom && right === left) return `${top} ${right}`
  if (right === left) return `${top} ${right} ${bottom}`
  return `${top} ${right} ${bottom} ${left}`
}

/**
 * Edits the one to four values of box sides (`padding`, `margin`, `inset`, `border-width`) or corners
 * (`border-radius`), linked as one value or each on its own.
 *
 * @param props - Value editing props.
 */
export function EditorSides(props: EditorValueProps) {
  const { property, value, onValueChange, info } = props
  const parts = cssValueSplit(value, ' ')
  const [top = '', right = top, bottom = top, left = right] = parts
  const sides = [top, right, bottom, left]
  const [linked, setLinked] = useState(() => sides.every((side) => side === top))

  if (value.includes('/') || parts.length > 4) return <p style={styleNote}>This value uses two radii per corner; edit it as text.</p>

  const labels = property.includes('radius') ? ['Top left', 'Top right', 'Bottom right', 'Bottom left'] : ['Top', 'Right', 'Bottom', 'Left']
  const takesLengths = !info || info.kinds.includes('length')

  /**
   * Edits one side, or every side while they are linked.
   *
   * @param index - Side to change.
   * @param next - Its new value.
   */
  const setSide = (index: number, next: string) =>
    onValueChange(linked ? next : joinSides(sides.map((side, sideIndex) => (sideIndex === index ? next : side))))

  /**
   * Shows the editor that suits one side: dimensions get the slider, keywords a select, and anything else text.
   *
   * @param label - Side name.
   * @param index - Side position.
   */
  const renderSide = (label: string, index: number) => {
    const side = sides[index] ?? ''
    const onSideChange = (next: string) => setSide(index, next)

    return (
      <div
        key={label}
        style={{ display: 'grid', gridTemplateColumns: '5rem minmax(0, 1fr)', alignItems: 'center', gap: '0.5rem' }}
      >
        <span>{label}</span>
        {takesLengths && (side === '' || cssValueParseDimension(side)) ? (
          <EditorDimension
            kind='length'
            label={label}
            value={side}
            onValueChange={onSideChange}
            info={info}
          />
        ) : takesLengths ? (
          <SuggestInput
            aria-label={label}
            value={side}
            suggestions={info?.keywords ?? []}
            onValueChange={onSideChange}
            style={styleCode}
          />
        ) : (
          <EditorKeyword
            {...props}
            value={side}
            onValueChange={onSideChange}
          />
        )}
      </div>
    )
  }

  return (
    <div style={styleStack}>
      <Toggle
        style={startStyle}
        pressed={linked}
        onPressedChange={(next) => {
          setLinked(next)
          // linked sides show one value, so the first side becomes every side's rather than the field hiding the others
          if (next && sides.some((side) => side !== top)) onValueChange(top)
        }}
      >
        Link sides
      </Toggle>
      {linked ? renderSide('All', 0) : labels.map(renderSide)}
    </div>
  )
}

/**
 * Edits a border-like combination (`border`, `outline`, `border-top`): a width, a line style, and a colour, each
 * optional.
 *
 * @param props - Value editing props.
 */
export function EditorBorder(props: EditorValueProps) {
  const { value, onValueChange, info, types } = props
  const lineStyleType = info && cssValueGetLineStyleType(info)
  const styles = lineStyleType ? types.getTypeKeywords(lineStyleType, true) : []
  const widths = types.getTypeKeywords('line-width')

  const tokens = cssValueSplit(value, ' ')
  const width = tokens.find((token) => cssValueParseDimension(token) || widths.includes(token)) ?? ''
  const style = tokens.find((token) => styles.includes(token)) ?? ''
  const color = tokens.filter((token) => token !== width && token !== style).join(' ')

  /**
   * Writes the border with one part changed.
   *
   * @param part - Parts to change.
   */
  const write = (part: Partial<{ width: string; style: string; color: string }>) => {
    const next = { width, style, color, ...part }
    return onValueChange([next.width, next.style, next.color].filter(Boolean).join(' '))
  }

  return (
    <div style={styleStack}>
      <span>Width</span>
      {width === '' || cssValueParseDimension(width) ? (
        <EditorDimension
          kind='length'
          label='Width'
          value={width}
          onValueChange={(next) => write({ width: next })}
          info={info}
        />
      ) : (
        <SuggestInput
          aria-label='Width'
          value={width}
          suggestions={widths}
          onValueChange={(next) => write({ width: next })}
          style={styleCode}
        />
      )}
      <div style={styleRow}>
        <span>Style</span>
        <CtrlSelectValue
          aria-label='Style'
          value={style || null}
          values={styles}
          placeholder='(none set)'
          onValueChange={(next) => write({ style: next })}
          overrides={{ propsTrigger: { style: styleGrow } }}
        />
        {style && <Button onClick={() => write({ style: '' })}>Clear</Button>}
      </div>
      <span>Colour</span>
      <EditorColor
        {...props}
        value={color}
        onValueChange={(next) => write({ color: next })}
      />
    </div>
  )
}

type ShadowLayer = { inset: boolean; lengths: string[]; color: string }

/**
 * Reads one shadow layer: `inset`, two to four lengths, and a colour, in any order.
 *
 * @param layer - Layer as written.
 */
const parseShadow = (layer: string): ShadowLayer => {
  const tokens = cssValueSplit(layer, ' ')
  return {
    inset: tokens.includes('inset'),
    lengths: tokens.filter((token) => cssValueParseDimension(token)),
    color: tokens.filter((token) => token !== 'inset' && !cssValueParseDimension(token)).join(' '),
  }
}

/**
 * Writes one shadow layer, filling skipped lengths with `0` so later ones keep their meaning.
 *
 * @param layer - Layer to write.
 */
const formatShadow = ({ inset, lengths, color }: ShadowLayer) => {
  const lastSet = lengths.findLastIndex(Boolean)
  const written = Array.from({ length: Math.max(2, lastSet + 1) }, (_, index) => lengths[index] || '0')
  return [inset ? 'inset' : '', ...written, color].filter(Boolean).join(' ')
}

/**
 * Edits a list of shadows (`box-shadow`, `text-shadow`): offsets, blur, spread, colour, and inset per layer. Spread and
 * inset only appear for properties that accept them.
 *
 * @param props - Value editing props.
 */
export function EditorShadow(props: EditorValueProps) {
  const { value, onValueChange, info } = props
  const layers = value.trim() === 'none' ? [] : cssValueSplit(value, ',').map(parseShadow)
  const spreads = !info || info.types.includes('spread-shadow')
  const lengthLabels = spreads ? ['X', 'Y', 'Blur', 'Spread'] : ['X', 'Y', 'Blur']

  /**
   * Writes the layers, or `none` once the last is removed.
   *
   * @param next - Layers to write.
   */
  const write = (next: ShadowLayer[]) => onValueChange(next.length ? next.map(formatShadow).join(', ') : 'none')

  /**
   * Writes the layers with one changed.
   *
   * @param index - Layer to change.
   * @param part - Parts of it to change.
   */
  const setLayer = (index: number, part: Partial<ShadowLayer>) =>
    write(layers.map((layer, layerIndex) => (layerIndex === index ? { ...layer, ...part } : layer)))

  return (
    <div style={styleStack}>
      {layers.map((layer, index) => (
        <ItemFieldset
          // layers have no identity of their own; their position is what CSS uses
          // eslint-disable-next-line @eslint-react/no-array-index-key
          key={index}
          legend={`Layer ${index + 1}`}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.5rem' }}>
            {lengthLabels.map((label, lengthIndex) => (
              <div
                key={label}
                style={{ display: 'grid', gap: '0.125rem' }}
              >
                <span>{label}</span>
                <EditorDimension
                  compact
                  kind='length'
                  label={label}
                  value={layer.lengths[lengthIndex] ?? ''}
                  onValueChange={(next) =>
                    setLayer(index, { lengths: lengthLabels.map((_, i) => (i === lengthIndex ? next : (layer.lengths[i] ?? ''))) })
                  }
                  info={undefined}
                />
              </div>
            ))}
          </div>
          <CollapsedColor
            {...props}
            fallback='(current colour)'
            info={undefined}
            value={layer.color}
            onValueChange={(next) => setLayer(index, { color: next })}
          />
          <div style={styleRow}>
            {spreads && (
              <label style={{ ...styleRow, ...styleGrow, gap: 0 }}>
                <Checkbox.Root
                  checked={layer.inset}
                  onCheckedChange={(inset) => setLayer(index, { inset })}
                >
                  <Checkbox.Indicator />
                </Checkbox.Root>
                Inset
              </label>
            )}
            <Button onClick={() => write(layers.filter((_, layerIndex) => layerIndex !== index))}>Remove layer</Button>
          </div>
        </ItemFieldset>
      ))}
      <Button
        style={startStyle}
        onClick={() => write([...layers, parseShadow('0 2px 4px rgb(0 0 0 / 0.2)')])}
      >
        Add layer
      </Button>
    </div>
  )
}

type BezierPoints = readonly [number, number, number, number]

// control points of the named curves, from CSS Easing Functions
const bezierPresets: Record<string, BezierPoints> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
}

/**
 * Reads the control points of a `cubic-bezier()` or a named curve.
 *
 * @param value - Easing as written.
 * @returns The four numbers, or `undefined` for steps, `linear()`, and anything else.
 */
const parseBezier = (value: string): BezierPoints | undefined => {
  const text = value.trim()
  const preset = bezierPresets[text]
  if (preset) return preset

  const numbers = /^cubic-bezier\(([^)]*)\)$/i.exec(text)?.[1]?.split(',').map(Number) ?? []
  const [x1, y1, x2, y2] = numbers
  if (numbers.length !== 4 || x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) return undefined
  return numbers.every(Number.isFinite) ? [x1, y1, x2, y2] : undefined
}

const round = (number: number) => Math.round(number * 100) / 100

/**
 * Drags the two control points of a `cubic-bezier()` curve. The x of each point stays between 0 and 1, as CSS
 * requires; y may overshoot for bouncy curves.
 *
 * @param props - Curve props.
 * @param props.points - The curve's control points.
 * @param props.onChange - Applies new control points.
 */
function BezierCurve({ points, onChange }: { points: BezierPoints; onChange: (points: BezierPoints) => void }) {
  const [dragging, setDragging] = useState<0 | 1>()
  const [x1, y1, x2, y2] = points
  // y runs from 1.5 at the top to -0.5 at the bottom, leaving room to overshoot
  const toY = (y: number) => (1.5 - y) / 2

  /**
   * Moves the dragged control point to the pointer.
   *
   * @param event - Pointer move over the curve.
   */
  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (dragging === undefined) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)))
    const y = round(1.5 - ((event.clientY - box.top) / box.height) * 2)
    onChange(dragging === 0 ? [x, y, x2, y2] : [x1, y1, x, y])
  }

  return (
    <svg
      role='img'
      aria-label={`Curve cubic-bezier(${points.join(', ')})`}
      viewBox='0 0 1 1'
      style={{
        width: '10rem',
        aspectRatio: 1,
        justifySelf: 'center',
        touchAction: 'none',
        border: '1px solid color-mix(in srgb, currentColor 20%, transparent)',
        borderRadius: '0.375rem',
      }}
      onPointerMove={move}
      onPointerUp={() => setDragging(undefined)}
    >
      <path
        d={`M0 ${toY(0)} C${x1} ${toY(y1)} ${x2} ${toY(y2)} 1 ${toY(1)}`}
        fill='none'
        stroke='currentColor'
        strokeWidth={0.015}
      />
      {[
        { name: 'start', from: [0, 0], point: [x1, y1] },
        { name: 'end', from: [1, 1], point: [x2, y2] },
      ].map(({ name, from: [fromX = 0, fromY = 0], point: [x = 0, y = 0] }) => (
        <g key={name}>
          <line
            x1={fromX}
            y1={toY(fromY)}
            x2={x}
            y2={toY(y)}
            stroke='currentColor'
            strokeOpacity={0.4}
            strokeWidth={0.01}
          />
          <circle
            cx={x}
            cy={toY(y)}
            r={0.04}
            style={{ cursor: 'grab', fill: 'light-dark(#0284c7, #38bdf8)' }}
            onPointerDown={(event) => {
              event.currentTarget.ownerSVGElement?.setPointerCapture(event.pointerId)
              setDragging(name === 'start' ? 0 : 1)
            }}
          />
        </g>
      ))}
    </svg>
  )
}

/**
 * Edits an easing function: a keyword from `@webref/css`, or a `cubic-bezier()` drawn as a curve with draggable
 * control points. Steps and `linear()` stay text, and so do lists of easings.
 *
 * @param props - Value editing props.
 */
export function EditorEasing({ value, onValueChange, types }: EditorValueProps) {
  if (cssValueSplit(value, ',').length > 1) return <p style={styleNote}>This value lists several easings; edit it as text.</p>

  const keywords = types.getTypeKeywords('easing-function', true)
  const points = parseBezier(value)

  return (
    <div style={styleStack}>
      <CtrlSelectValue
        aria-label='Easing keyword'
        value={keywords.includes(value.trim()) ? value.trim() : null}
        values={keywords}
        placeholder={points ? 'Custom curve' : 'Choose a keyword…'}
        onValueChange={onValueChange}
      />
      {points && (
        <>
          <BezierCurve
            points={points}
            onChange={(next) => onValueChange(`cubic-bezier(${next.join(', ')})`)}
          />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.25rem' }}>
            {(['x1', 'y1', 'x2', 'y2'] as const).map((name, index) => (
              <NumberField.Root
                key={name}
                value={points[index]}
                step={0.05}
                // x stays between 0 and 1, as CSS requires; y may overshoot
                min={index % 2 === 0 ? 0 : undefined}
                max={index % 2 === 0 ? 1 : undefined}
                format={{ useGrouping: false, maximumFractionDigits: 2 }}
                onValueChange={(next) => {
                  if (next !== null) onValueChange(`cubic-bezier(${points.map((p, i) => (i === index ? next : p)).join(', ')})`)
                }}
              >
                <NumberField.Input
                  aria-label={name}
                  style={{ ...styleCode, width: '100%' }}
                />
              </NumberField.Root>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

type TransitionEntry = { property: string; duration: string; easing: string; delay: string; behavior: string }

/**
 * Reads one transition: its property, duration, easing, delay, and behaviour, in any order.
 *
 * @param entry - Transition as written.
 * @param isEasing - Decides whether a token is an easing function.
 */
const parseTransition = (entry: string, isEasing: (token: string) => boolean): TransitionEntry => {
  const parsed: TransitionEntry = { property: '', duration: '', easing: '', delay: '', behavior: '' }
  for (const token of cssValueSplit(entry, ' ')) {
    const unit = cssValueParseDimension(token)?.unit
    if (unit === 's' || unit === 'ms') {
      if (parsed.duration) parsed.delay = token
      else parsed.duration = token
    } else if (token === 'normal' || token === 'allow-discrete') {
      parsed.behavior = token
    } else if (isEasing(token)) {
      parsed.easing = token
    } else {
      parsed.property = token
    }
  }
  return parsed
}

/**
 * Edits a list of transitions: property, duration, easing, and delay per entry; the transition behaviour is kept.
 *
 * @param props - Value editing props.
 */
export function EditorTransition(props: EditorValueProps) {
  const { value, onValueChange, types } = props
  const keywords = types.getTypeKeywords('easing-function', true)
  // judged by the token alone: in the context of `transition-timing-function`, every token would count as an easing
  const isEasing = (token: string) => keywords.includes(token) || types.detectValueKind('', token) === 'easing'
  const entries = value.trim() === 'none' ? [] : cssValueSplit(value, ',').map((entry) => parseTransition(entry, isEasing))

  /**
   * Writes the entries, or `none` once the last is removed.
   *
   * @param next - Entries to write.
   */
  const write = (next: TransitionEntry[]) =>
    onValueChange(
      next.length
        ? next.map((entry) => [entry.property, entry.duration, entry.easing, entry.delay, entry.behavior].filter(Boolean).join(' ')).join(', ')
        : 'none',
    )

  /**
   * Writes the entries with one changed.
   *
   * @param index - Entry to change.
   * @param part - Parts of it to change.
   */
  const setEntry = (index: number, part: Partial<TransitionEntry>) =>
    write(entries.map((entry, entryIndex) => (entryIndex === index ? { ...entry, ...part } : entry)))

  return (
    <div style={styleStack}>
      {entries.map((entry, index) => (
        <ItemFieldset
          // entries have no identity of their own; their position is what CSS uses
          // eslint-disable-next-line @eslint-react/no-array-index-key
          key={index}
          legend={`Transition ${index + 1}`}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '4.5rem minmax(0, 1fr)', alignItems: 'center', gap: '0.5rem' }}>
            <span>Property</span>
            <Input
              aria-label='Transitioned property'
              style={styleCode}
              placeholder='all'
              value={entry.property}
              onValueChange={(property) => setEntry(index, { property })}
            />
            <span>Duration</span>
            <EditorDimension
              compact
              kind='time'
              label='Duration'
              value={entry.duration}
              onValueChange={(next) => setEntry(index, { duration: next })}
              info={undefined}
            />
            <span>Easing</span>
            <CtrlSelectValue
              aria-label='Easing'
              value={entry.easing || null}
              values={[...(entry.easing && !keywords.includes(entry.easing) ? [entry.easing] : []), ...keywords]}
              placeholder='(default)'
              onValueChange={(easing) => setEntry(index, { easing })}
            />
            <span>Delay</span>
            <EditorDimension
              compact
              kind='time'
              label='Delay'
              value={entry.delay}
              onValueChange={(next) => setEntry(index, { delay: next })}
              info={undefined}
            />
          </div>
          <Button
            style={startStyle}
            onClick={() => write(entries.filter((_, entryIndex) => entryIndex !== index))}
          >
            Remove transition
          </Button>
        </ItemFieldset>
      ))}
      <Button
        style={startStyle}
        onClick={() => write([...entries, parseTransition('all 150ms ease', isEasing)])}
      >
        Add transition
      </Button>
    </div>
  )
}

const gradientShapes = ['linear', 'radial', 'conic'] as const

type Gradient = { repeating: boolean; shape: (typeof gradientShapes)[number]; config: string; stops: string[] }

// keywords that start each gradient's first argument, offered as suggestions
const gradientConfigs: Record<Gradient['shape'], string[]> = {
  linear: ['to top', 'to right', 'to bottom', 'to left', 'to bottom right'],
  radial: ['circle', 'ellipse', 'circle at center', 'closest-side'],
  conic: ['from 0deg', 'at center', 'from 90deg at center'],
}

/**
 * Edits a single CSS gradient: its type, direction or shape, and colour stops, with a live swatch. Other images (such
 * as `url()`) and several layers stay text.
 *
 * @param props - Value editing props.
 */
export function EditorGradient(props: EditorValueProps) {
  const { value, onValueChange, types } = props
  const text = value.trim()

  if (!text || text === 'none') {
    return (
      <Button
        style={startStyle}
        onClick={() => onValueChange('linear-gradient(180deg, currentColor, transparent)')}
      >
        Start a gradient
      </Button>
    )
  }

  const match = /^(repeating-)?(linear|radial|conic)-gradient\((.*)\)$/is.exec(text)
  const shape = gradientShapes.find((option) => option === match?.[2]?.toLowerCase())
  // a single gradient keeps its commas inside its parentheses; more top-level parts mean several layers
  if (!match || !shape || cssValueSplit(text, ',').length > 1) {
    return <p style={styleNote}>Only a single gradient has tools; edit other images and layers as text.</p>
  }

  const parts = cssValueSplit(match[3] ?? '', ',')
  // the first argument is a direction or shape unless it starts with a colour
  const firstToken = cssValueSplit(parts[0] ?? '', ' ')[0] ?? ''
  const hasConfig = !firstToken.startsWith('var(') && types.detectValueKind('', firstToken) !== 'color'
  const gradient: Gradient = {
    repeating: Boolean(match[1]),
    shape,
    config: hasConfig ? (parts[0] ?? '') : '',
    stops: hasConfig ? parts.slice(1) : parts,
  }

  /**
   * Writes the gradient with some parts changed.
   *
   * @param part - Parts to change.
   */
  const write = (part: Partial<Gradient>) => {
    const next = { ...gradient, ...part }
    return onValueChange(`${next.repeating ? 'repeating-' : ''}${next.shape}-gradient(${[next.config, ...next.stops].filter(Boolean).join(', ')})`)
  }

  /**
   * Writes the stops with one changed.
   *
   * @param index - Stop to change.
   * @param stop - Its new text.
   */
  const setStop = (index: number, stop: string) => write({ stops: gradient.stops.map((item, itemIndex) => (itemIndex === index ? stop : item)) })
  const configLabel = gradient.shape === 'linear' ? 'Direction' : 'Shape and position'

  return (
    <div style={styleStack}>
      <div
        style={{
          height: '2.5rem',
          border: '1px solid color-mix(in srgb, currentColor 20%, transparent)',
          borderRadius: '0.375rem',
          backgroundImage: text,
        }}
      />
      <div style={styleRow}>
        <CtrlSelectValue
          aria-label='Gradient type'
          value={gradient.shape}
          values={gradientShapes}
          onValueChange={(option) => {
            const next = gradientShapes.find((candidate) => candidate === option)
            if (next) write({ shape: next, config: '' })
          }}
          overrides={{ propsTrigger: { style: styleGrow } }}
        />
        <label style={{ ...styleRow, gap: 0 }}>
          <Checkbox.Root
            checked={gradient.repeating}
            onCheckedChange={(repeating) => write({ repeating })}
          >
            <Checkbox.Indicator />
          </Checkbox.Root>
          Repeating
        </label>
      </div>
      <span>{configLabel}</span>
      {gradient.shape === 'linear' && (gradient.config === '' || cssValueParseDimension(gradient.config)) ? (
        <EditorDimension
          kind='angle'
          label='Direction'
          value={gradient.config}
          onValueChange={(next) => write({ config: next })}
          info={undefined}
        />
      ) : (
        <SuggestInput
          aria-label={configLabel}
          value={gradient.config}
          suggestions={gradientConfigs[gradient.shape]}
          onValueChange={(next) => write({ config: next })}
          style={styleCode}
        />
      )}
      {gradient.stops.map((stop, index) => {
        const tokens = cssValueSplit(stop, ' ')
        const color = tokens.filter((token) => !cssValueParseDimension(token)).join(' ')
        const positions = tokens.filter((token) => cssValueParseDimension(token))

        return (
          <ItemFieldset
            // stops have no identity of their own; their position is what CSS uses
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={index}
            legend={`Stop ${index + 1}`}
          >
            <CollapsedColor
              {...props}
              fallback='(none)'
              info={undefined}
              value={color}
              onValueChange={(next) => setStop(index, [next, ...positions].join(' '))}
            />
            <div style={styleRow}>
              <span>Position</span>
              <div style={styleGrow}>
                <EditorDimension
                  compact
                  kind='percentage'
                  label={`Stop ${index + 1} position`}
                  value={positions[0] ?? ''}
                  onValueChange={(next) => setStop(index, [color, next, ...positions.slice(1)].filter(Boolean).join(' '))}
                  info={undefined}
                />
              </div>
              <Button onClick={() => write({ stops: gradient.stops.filter((_, stopIndex) => stopIndex !== index) })}>Remove</Button>
            </div>
          </ItemFieldset>
        )
      })}
      <Button
        style={startStyle}
        onClick={() => write({ stops: [...gradient.stops, 'currentColor'] })}
      >
        Add stop
      </Button>
    </div>
  )
}

// a starting argument for each kind a transform function's arguments accept
const defaultArguments: Partial<Record<string, string>> = { angle: '0deg', length: '0px', percentage: '0%', number: '1' }
const dimensionKinds = ['length', 'percentage', 'number', 'integer', 'angle', 'time'] as const

type TransformFunction = { name: string; args: string[] }

/**
 * Edits a list of transform functions, such as `rotate(45deg) scale(1.2)`: each function from `@webref/css`'s
 * `<transform-function>`, with an editor per argument suited to its kind.
 *
 * @param props - Value editing props.
 */
export function EditorTransform({ value, onValueChange, types }: EditorValueProps) {
  const functions = types.getTypeFunctions('transform-function')
  const text = value.trim()
  const tokens = text === 'none' ? [] : cssValueSplit(text, ' ')
  const items = tokens.flatMap((token): TransformFunction[] => {
    const match = /^([\w-]+)\((.*)\)$/s.exec(token)
    return match?.[1] ? [{ name: match[1], args: cssValueSplit(match[2] ?? '', ',') }] : []
  })

  if (items.length !== tokens.length) return <p style={styleNote}>This transform is not a list of functions; edit it as text.</p>

  /**
   * Writes the functions, or `none` once the last is removed.
   *
   * @param next - Functions to write.
   */
  const write = (next: TransformFunction[]) =>
    onValueChange(next.length ? next.map(({ name, args }) => `${name}(${args.join(', ')})`).join(' ') : 'none')

  /**
   * Gives a function arguments that suit it, from the kinds its syntax accepts.
   *
   * @param name - Transform function name.
   */
  const withDefaults = (name: string): TransformFunction => ({ name, args: [defaultArguments[types.getFunctionKinds(name)[0] ?? ''] ?? '0'] })

  return (
    <div style={styleStack}>
      {items.map((item, index) => (
        <ItemFieldset
          // functions apply in order, so their position is their identity
          // eslint-disable-next-line @eslint-react/no-array-index-key
          key={index}
          legend={`Function ${index + 1}`}
        >
          <div style={styleRow}>
            <CtrlSelectValue
              aria-label={`Function ${index + 1}`}
              value={item.name}
              values={functions.includes(item.name) ? functions : [item.name, ...functions]}
              onValueChange={(name) => write(items.map((other, otherIndex) => (otherIndex === index ? withDefaults(name) : other)))}
              overrides={{ propsTrigger: { style: { ...styleCode, ...styleGrow } } }}
            />
            <Button onClick={() => write(items.filter((_, otherIndex) => otherIndex !== index))}>Remove</Button>
          </div>
          {item.args.map((arg, argIndex) => {
            const kind = dimensionKinds.find((option) => option === types.detectValueKind('', arg))
            /**
             * Writes the functions with this argument changed.
             *
             * @param next - The argument's new value.
             */
            const setArg = (next: string) =>
              write(
                items.map((other, otherIndex) =>
                  otherIndex === index ? { ...other, args: other.args.map((a, i) => (i === argIndex ? next : a)) } : other,
                ),
              )
            const label = `${item.name} argument ${argIndex + 1}`

            return kind ? (
              <EditorDimension
                // arguments are positional
                // eslint-disable-next-line @eslint-react/no-array-index-key
                key={argIndex}
                kind={kind}
                label={label}
                value={arg}
                onValueChange={setArg}
                info={undefined}
              />
            ) : (
              <Input
                // arguments are positional
                // eslint-disable-next-line @eslint-react/no-array-index-key
                key={argIndex}
                aria-label={label}
                style={styleCode}
                value={arg}
                onValueChange={setArg}
              />
            )
          })}
        </ItemFieldset>
      ))}
      <CtrlSelectValue
        aria-label='Add a function'
        value={null}
        values={functions}
        placeholder='Add a function…'
        onValueChange={(name) => write([...items, withDefaults(name)])}
        overrides={{ propsTrigger: { style: styleCode } }}
      />
    </div>
  )
}

// complete stacks from Modern Font Stacks (modernfontstacks.com, CC0), which fall back to the generic family
const fontStacks: Record<string, string> = {
  'System UI': 'system-ui, sans-serif',
  Humanist: "Seravek, 'Gill Sans Nova', Ubuntu, Calibri, 'DejaVu Sans', source-sans-pro, sans-serif",
  Transitional: "Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif",
  'Monospace code': "ui-monospace, 'Cascadia Code', 'Source Code Pro', Menlo, Consolas, 'DejaVu Sans Mono', monospace",
}

/**
 * Edits a font stack: an ordered list of families, with the generic families from `@webref/css` and complete stacks
 * to start from.
 *
 * @param props - Value editing props.
 */
export function EditorFontFamily({ value, onValueChange, types }: EditorValueProps) {
  const families = cssValueSplit(value, ',')
  const generics = types.getTypeKeywords('generic-font-family', true)

  /**
   * Writes the stack.
   *
   * @param next - Families in order of preference.
   */
  const write = (next: string[]) => onValueChange(next.join(', '))

  /**
   * Swaps a family with its neighbour.
   *
   * @param index - Family to move.
   * @param offset - `-1` to move it up, `1` to move it down.
   */
  const move = (index: number, offset: number) => {
    const next = [...families]
    const [family] = next.splice(index, 1)
    if (family !== undefined) next.splice(index + offset, 0, family)
    write(next)
  }

  return (
    <div style={styleStack}>
      {families.map((family, index) => (
        <div
          // families are ordered by preference, so their position is their identity
          // eslint-disable-next-line @eslint-react/no-array-index-key
          key={index}
          style={{ ...styleRow, gap: '0.25rem' }}
        >
          <Input
            aria-label={`Family ${index + 1}`}
            style={{ ...styleGrow, fontFamily: family }}
            value={family}
            onValueChange={(next) => write(families.map((other, otherIndex) => (otherIndex === index ? next : other)))}
          />
          <Button
            aria-label={`Move ${family} up`}
            disabled={index === 0}
            onClick={() => move(index, -1)}
          >
            ↑
          </Button>
          <Button
            aria-label={`Move ${family} down`}
            disabled={index === families.length - 1}
            onClick={() => move(index, 1)}
          >
            ↓
          </Button>
          <Button
            aria-label={`Remove ${family}`}
            onClick={() => write(families.filter((_, otherIndex) => otherIndex !== index))}
          >
            ×
          </Button>
        </div>
      ))}
      <div style={{ ...styleRow, gap: '0.25rem' }}>
        <CtrlSelectValue
          aria-label='Add a generic family'
          value={null}
          values={generics}
          placeholder='Add a generic family…'
          onValueChange={(generic) => write([...families, generic])}
          overrides={{ propsTrigger: { style: styleGrow } }}
        />
        <CtrlSelectValue
          aria-label='Use a font stack'
          value={null}
          values={Object.keys(fontStacks)}
          placeholder='Use a font stack…'
          onValueChange={(name) => onValueChange(fontStacks[name] ?? value)}
          overrides={{ propsTrigger: { style: styleGrow } }}
        />
      </div>
    </div>
  )
}

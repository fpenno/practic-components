import { Input, Toggle } from '@/components/base-ui/styled'
import { cssValueGlobalKeywords, cssValueLoadTypes, cssValueKinds, type CssValueKind } from '@/lib/css-value-types'
import { CtrlSelectValue } from '@/widgets/controls/select-value'
import { PanelFloating } from '@/widgets/panels/panel-floating'
import { Suspense, use } from 'react'
import {
  EditorBorder,
  EditorEasing,
  EditorFontFamily,
  EditorGradient,
  EditorShadow,
  EditorSides,
  EditorTransform,
  EditorTransition,
} from './editors-composite'
import { styleCode, styleGrow, styleNote, styleRow, styleStack } from './styles'
import { EditorColor, EditorDimension, EditorKeyword, type EditorValueProps } from './editors-value'

/** A labelled set of custom properties a value can reference with `var()`. */
export type CssValueVariables = { label: string; names: readonly string[] }

export type CssValueEditorProps = {
  /** Property the value belongs to, as typed; React `style={}` names are accepted. */
  property: string
  value: string
  /** Applies a new value; returns `false` when it was refused. */
  onValueChange: (value: string) => boolean
  /** The kind chosen for this value, or `undefined` to detect it. */
  kind: CssValueKind | undefined
  onKindChange: (kind: CssValueKind) => void
  /** Custom properties offered as `var()` references, such as a theme's tokens. */
  variables: readonly CssValueVariables[]
}

/**
 * Shows the tools for a kind of value; kinds without dedicated tools are edited as text only.
 *
 * @param props - Value editing props.
 */
function ValueKindEditor({
  kind,
  ...props
}: EditorValueProps & {
  /** Kind of value to edit. */
  kind: CssValueKind
}) {
  switch (kind) {
    case 'color':
      return <EditorColor {...props} />
    case 'keyword':
      return <EditorKeyword {...props} />
    case 'length':
    case 'percentage':
    case 'number':
    case 'integer':
    case 'angle':
    case 'time':
      return (
        <EditorDimension
          {...props}
          kind={kind}
        />
      )
    case 'sides':
      return <EditorSides {...props} />
    case 'border':
      return <EditorBorder {...props} />
    case 'shadow':
      return <EditorShadow {...props} />
    case 'transition':
      return <EditorTransition {...props} />
    case 'easing':
      return <EditorEasing {...props} />
    case 'image':
      return <EditorGradient {...props} />
    case 'transform':
      return <EditorTransform {...props} />
    case 'font-family':
      return <EditorFontFamily {...props} />
    default:
      return null
  }
}

/**
 * Edits one value once the CSS definitions have loaded: choose what kind of value it is, then use the tools for that
 * kind.
 *
 * @param props - The value, its property, and how to change them.
 */
function CssValueEditorBody({ property, value, onValueChange, kind, onKindChange, variables }: CssValueEditorProps) {
  const types = use(cssValueLoadTypes())
  const cssProperty = types.toCssPropertyName(property.trim())
  const info = types.getPropertyInfo(cssProperty)
  const currentKind = kind ?? types.detectValueKind(cssProperty, value)

  const options = new Set([...types.getKindOptions(cssProperty), currentKind])

  return (
    <div style={{ ...styleStack, gap: '0.75rem', fontSize: '0.875rem' }}>
      <div style={styleRow}>
        <span>Kind</span>
        <CtrlSelectValue
          aria-label='Kind'
          value={currentKind}
          values={[...options]}
          onValueChange={(option) => {
            const next = cssValueKinds.find((candidate) => candidate === option)
            if (next) onKindChange(next)
          }}
          overrides={{ propsTrigger: { style: styleGrow } }}
        />
      </div>

      <ValueKindEditor
        kind={currentKind}
        property={cssProperty}
        value={value}
        onValueChange={onValueChange}
        info={info}
        types={types}
      />

      <Input
        aria-label='Value'
        style={styleCode}
        value={value}
        onValueChange={onValueChange}
      />

      <div style={{ ...styleRow, flexWrap: 'wrap', gap: '0.25rem' }}>
        {cssValueGlobalKeywords.map((keyword) => (
          <Toggle
            key={keyword}
            pressed={value.trim() === keyword}
            onPressedChange={() => onValueChange(keyword)}
          >
            {keyword}
          </Toggle>
        ))}
      </div>

      <CtrlSelectValue
        aria-label='Variable'
        value={null}
        groups={variables.map(({ label, names }) => ({ label, values: names }))}
        placeholder='Use a variable…'
        onValueChange={(name) => onValueChange(`var(${name})`)}
        overrides={{ propsTrigger: { style: styleCode } }}
      />
    </div>
  )
}

/**
 * Edits one CSS value with tools suited to it: a colour picker and mixer, sliders with units, a shadow or gradient
 * builder, an easing curve, and more, chosen from the property's syntax in `@webref/css` (loaded on first use). The
 * text stays the source of truth, so every change goes through the same validation as typing it.
 *
 * @param props - The value, its property, and how to change them.
 */
export function CssValueEditor(props: CssValueEditorProps) {
  return (
    <Suspense fallback={<p style={styleNote}>Loading CSS definitions…</p>}>
      <CssValueEditorBody {...props} />
    </Suspense>
  )
}

/**
 * Opens a {@link CssValueEditor} for one value in a floating panel from a ✎ button. The panel does not block the page, so
 * what the value styles stays visible while editing; it can be dragged and pinned, and each button owns its panel, so
 * several can be open at once.
 *
 * @param props - The value, its property, and how to change them.
 */
export function CssValuePanel(props: CssValueEditorProps) {
  const name = props.property || 'value'

  return (
    <PanelFloating
      title={name}
      trigger={{ 'aria-label': `Edit ${name} with tools`, children: '✎', style: { flexShrink: 0 } }}
      draggable
      // beside the button, on the side away from an editor panel that usually sits at the page's end
      overrides={{ propsPositioner: { side: 'left', align: 'start', collisionAvoidance: { side: 'flip' } } }}
    >
      <CssValueEditor {...props} />
    </PanelFloating>
  )
}

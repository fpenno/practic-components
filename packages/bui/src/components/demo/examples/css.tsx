import { Persist, type PersistKeys } from '@/components/persist'
import type { CssValueKind } from '@/lib/css-value-types'
import { CtrlSelectValue } from '@/widgets/controls/select-value'
import { CssValueEditor, CssValuePanel } from '@/widgets/css/css-value-editor'
import { styleCode, styleRow, styleStack } from '@/widgets/css/styles'
import { TailwindClassField } from '@/widgets/css/tailwind-class-field'
import { useId } from 'react'

type BoxStyle = Record<string, string>

// one property per kind of tool, so the examples show each editor
const initialBoxStyle: BoxStyle = {
  'background-color': 'color-mix(in oklab, CanvasText 10%, transparent)',
  padding: '1rem 1.5rem',
  border: '2px dashed currentColor',
  'border-radius': '0.5rem',
  'box-shadow': '0 4px 12px rgb(0 0 0 / 0.25)',
  transform: 'rotate(-2deg)',
  transition: 'transform 300ms ease-out',
  'font-family': 'system-ui, sans-serif',
  'background-image': 'linear-gradient(135deg, transparent, rgb(56 189 248 / 0.3))',
}

type KindChoices = Record<string, CssValueKind>

/**
 * Shows a sample box styled by edited declarations, written as a CSS rule for the box so values apply exactly as CSS
 * reads them, as they would in a theme.
 *
 * @param props - Box props.
 * @param props.declarations - Property values by CSS name.
 */
function StyledBox({ declarations }: { declarations: BoxStyle }) {
  const id = useId()
  const rule = `#${CSS.escape(id)} { ${Object.entries(declarations)
    .map(([property, value]) => `${property}: ${value};`)
    .join(' ')} }`

  return (
    <>
      <style>{rule}</style>
      <div id={id}>Styled by the values below</div>
    </>
  )
}

/**
 * Shows a box styled by several CSS values, each edited in a draggable, pinnable panel with tools for its kind of value.
 *
 * @param props - Optional persistence keys; the chosen kinds are stored beside the values under `<data-attr>:kinds`.
 */
export function CssValuePanelExample(props: PersistKeys) {
  return (
    <Persist.Root
      {...props}
      initialValue={initialBoxStyle}
    >
      {({ value, setValue }) => (
        <Persist.Root<KindChoices>
          data-key={props['data-key']}
          data-attr={props['data-attr'] && `${props['data-attr']}:kinds`}
          initialValue={{}}
        >
          {(kinds) => (
            <div style={{ ...styleStack, width: '100%' }}>
              <StyledBox declarations={value} />
              {Object.entries(value).map(([property, propertyValue]) => (
                <div
                  key={property}
                  style={styleRow}
                >
                  <CssValuePanel
                    property={property}
                    value={propertyValue}
                    onValueChange={(next) => {
                      setValue((current) => ({ ...current, [property]: next }))
                      return true
                    }}
                    kind={kinds.value[property]}
                    onKindChange={(kind) => kinds.setValue((current) => ({ ...current, [property]: kind }))}
                    variables={[]}
                  />
                  <code style={styleCode}>
                    {property}: {propertyValue}
                  </code>
                </div>
              ))}
            </div>
          )}
        </Persist.Root>
      )}
    </Persist.Root>
  )
}

const tokens = ['--accent', '--surface', '--radius']

type EditorState = { property: string; values: BoxStyle; kinds: KindChoices }

const initialEditorState: EditorState = { property: 'box-shadow', values: initialBoxStyle, kinds: {} }

/**
 * Shows the value editor inline for one property at a time, offering a few custom properties as `var()` references.
 *
 * @param props - Optional persistence keys; without `data-attr` the edits stay local.
 */
export function CssValueEditorExample(props: PersistKeys) {
  return (
    <Persist.Root
      {...props}
      initialValue={initialEditorState}
    >
      {({ value, setValue }) => (
        <div style={{ ...styleStack, width: '100%', maxWidth: '24rem' }}>
          <CtrlSelectValue
            aria-label='Property'
            value={value.property}
            values={Object.keys(initialBoxStyle)}
            onValueChange={(property) => setValue((current) => ({ ...current, property }))}
            overrides={{ propsTrigger: { style: styleCode } }}
          />
          <CssValueEditor
            // each property keeps its own editor state, such as linked sides or a colour notation
            key={value.property}
            property={value.property}
            value={value.values[value.property] ?? ''}
            onValueChange={(next) => {
              setValue((current) => ({ ...current, values: { ...current.values, [current.property]: next } }))
              return true
            }}
            kind={value.kinds[value.property]}
            onKindChange={(kind) => setValue((current) => ({ ...current, kinds: { ...current.kinds, [current.property]: kind } }))}
            variables={[{ label: 'Theme tokens', names: tokens }]}
          />
        </div>
      )}
    </Persist.Root>
  )
}

/**
 * Lists the classes the Tailwind class field suggests and checks, loading Tailwind only once the field is focused.
 */
const listTailwindClasses = async () => (await import('@/lib/tailwind-compile')).tailwindListClasses()

/**
 * Shows the Tailwind class field, suggesting classes as you type and flagging ones Tailwind does not know.
 *
 * @param props - Optional persistence keys; without `data-attr` the classes stay local.
 */
export function TailwindClassFieldExample(props: PersistKeys) {
  return (
    <Persist.Root
      {...props}
      initialValue='px-3 py-1 rounded-md hover:bg-black/5'
    >
      {({ value, setValue }) => (
        <div style={{ width: '100%', maxWidth: '24rem' }}>
          <TailwindClassField
            value={value}
            onValueChange={setValue}
            listClasses={listTailwindClasses}
          />
        </div>
      )}
    </Persist.Root>
  )
}

import { Field } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import { createContext, use } from 'react'
import type { PersistedWidgetProps } from './widget-props'

/** The stored text of a `FieldWidget.Root`, which its `Control` shows and changes. */
const FieldWidgetValueContext = createContext<{ value: string; setValue: (next: string) => void } | null>(null)

export type FieldWidgetRootProps = PersistedWidgetProps<Field.Root.Props, string, never> & Pick<Field.Root.Props, 'children'>

/**
 * A field whose text can persist: Base UI's field root, its control's text kept through `@practic/persist`. The
 * root's own props, such as `name`, `disabled`, `invalid` and `validate`, pass through.
 *
 * @param props - Root props. `initialValue`: Text shown until some is stored; empty by default. `data-attr`: Attribute
 * the text persists under; without it, the text stays local. `children`: The parts: `Field.Label`, a
 * `FieldWidget.Control`, and any `Field.Description` or `Field.Error`, in the order wanted.
 */
function Root({ initialValue = '', 'data-key': key, 'data-attr': attr, children, ...rootProps }: FieldWidgetRootProps) {
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Field.Root {...rootProps}>
          <FieldWidgetValueContext value={{ value, setValue }}>{children}</FieldWidgetValueContext>
        </Field.Root>
      )}
    </Persist.Root>
  )
}

export type FieldWidgetControlProps = Omit<Field.Control.Props, 'value' | 'defaultValue'>

/**
 * The field's input: Base UI's control, showing and changing the text its `FieldWidget.Root` keeps. Its own props,
 * such as `type`, `placeholder` and `required`, pass through; outside a `FieldWidget.Root` it keeps its own text.
 *
 * @param props - Control props. `onValueChange`: Called after each change is stored.
 */
function Control({ onValueChange, ...props }: FieldWidgetControlProps) {
  const field = use(FieldWidgetValueContext)
  return (
    <Field.Control
      {...props}
      value={field?.value}
      onValueChange={(next, details) => {
        field?.setValue(next)
        onValueChange?.(next, details)
      }}
    />
  )
}

/** Props for the elements the `FieldWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type FieldWidgetOverrides = WidgetOverrides<{
  Label: Field.Label.Props
  Control: FieldWidgetControlProps
  Description: Field.Description.Props
}>

export type FieldWidgetProps = Omit<FieldWidgetRootProps, 'children'> & {
  /** Visible label of the control, such as `Name`. */
  label: NonNullable<Field.Label.Props['children']>
  /** Help shown below the control. */
  description?: Field.Description.Props['children']
  /** Props for the label, the control (such as `type`, `placeholder`, `required`) and the description. */
  overrides?: FieldWidgetOverrides
}

/**
 * The common field: a label, the control, and a description below it, whose text can persist. The root's own props,
 * such as `name`, `disabled` and `validate`, pass through; any other arrangement composes `FieldWidget.Root`.
 *
 * @param props - Field props.
 */
function FieldWidgetPreset({ label, description, overrides = {}, ...rootProps }: FieldWidgetProps) {
  const { propsLabel, propsControl, propsDescription } = overrides
  return (
    <Root {...rootProps}>
      <Field.Label {...widgetOverrideNoChildren<Field.Label.Props>({}, propsLabel)}>{label}</Field.Label>
      <Control {...widgetOverride<FieldWidgetControlProps>({}, propsControl)} />
      {description !== undefined && (
        <Field.Description {...widgetOverrideNoChildren<Field.Description.Props>({}, propsDescription)}>{description}</Field.Description>
      )}
    </Root>
  )
}

/**
 * A field whose text can persist: the preset (`<FieldWidget label='Name' />`), and the parts that add to Base UI's,
 * `Root` (the stored text) and `Control` (bound to it). The label, description and error are the styled `Field` ones.
 *
 * @example
 * <FieldWidget.Root name='code' data-key='practic_app_code' data-attr='value'>
 *   <Field.Label>Code</Field.Label>
 *   <FieldWidget.Control inputMode='numeric' required />
 *   <Field.Error match='valueMissing'>Enter the code.</Field.Error>
 * </FieldWidget.Root>
 */
export const FieldWidget = Object.assign(FieldWidgetPreset, { Root, Control })

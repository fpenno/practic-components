import { Checkbox } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { widgetOverride, type WidgetOverrides } from '@/lib/overrides'
import type { ComponentProps } from 'react'
import type { PersistedWidgetProps } from './widget-props'

export type CheckboxWidgetRootProps = PersistedWidgetProps<Checkbox.Root.Props, boolean, 'checked' | 'defaultChecked'> &
  Pick<Checkbox.Root.Props, 'children'>

/**
 * A checkbox whose checked state can persist: Base UI's checkbox, its state kept through `@practic/persist`. The
 * root's own props, such as `disabled`, `name` and `required`, pass through.
 *
 * @param props - Checkbox props. `initialValue`: Whether it starts checked until a state is stored; unchecked by
 * default. `data-attr`: Attribute the state persists under; without it, the state stays local. `onCheckedChange`:
 * Called after each change is stored. `children`: Its `Checkbox.Indicator`.
 */
function Root({ initialValue = false, 'data-key': key, 'data-attr': attr, onCheckedChange, children, ...rootProps }: CheckboxWidgetRootProps) {
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Checkbox.Root
          {...rootProps}
          checked={value}
          onCheckedChange={(next, details) => {
            setValue(next)
            onCheckedChange?.(next, details)
          }}
        >
          {children}
        </Checkbox.Root>
      )}
    </Persist.Root>
  )
}

/** Props for the elements the `CheckboxWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type CheckboxWidgetOverrides = WidgetOverrides<{ Label: ComponentProps<'label'>; Indicator: Checkbox.Indicator.Props }>

export type CheckboxWidgetProps = Omit<CheckboxWidgetRootProps, 'children'> &
  // the label beside the checkbox, such as `Accept terms`
  Required<Pick<ComponentProps<'label'>, 'children'>> & {
    /** Props for the label around the checkbox and for its indicator. */
    overrides?: CheckboxWidgetOverrides
  }

/**
 * The common checkbox: the box and its label, whose checked state can persist. The root's own props pass through;
 * any other arrangement composes `CheckboxWidget.Root`.
 *
 * @param props - Checkbox props. `children`: Label beside the checkbox.
 */
function CheckboxWidgetPreset({ children, overrides = {}, ...rootProps }: CheckboxWidgetProps) {
  const { propsLabel, propsIndicator } = overrides
  return (
    <label {...widgetOverride<ComponentProps<'label'>>({}, propsLabel)}>
      <Root {...rootProps}>
        <Checkbox.Indicator {...widgetOverride<Checkbox.Indicator.Props>({}, propsIndicator)} />
      </Root>
      {children}
    </label>
  )
}

/**
 * A checkbox whose checked state can persist: the preset (`<CheckboxWidget>Accept terms</CheckboxWidget>`), and
 * `Root`, the stored checkbox, to compose with the styled `Checkbox.Indicator`.
 *
 * @example
 * <label>
 *   <CheckboxWidget.Root data-key='practic_app_terms' data-attr='value'>
 *     <Checkbox.Indicator />
 *   </CheckboxWidget.Root>
 *   I accept the <a href='/terms'>terms</a>
 * </label>
 */
export const CheckboxWidget = Object.assign(CheckboxWidgetPreset, { Root })

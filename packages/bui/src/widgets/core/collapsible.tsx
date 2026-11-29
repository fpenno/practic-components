import { Collapsible } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { PersistedWidgetProps } from './widget-props'

export type CollapsibleWidgetRootProps = PersistedWidgetProps<Collapsible.Root.Props, boolean, 'open' | 'defaultOpen'> &
  Pick<Collapsible.Root.Props, 'children'>

/**
 * A collapsible whose open state can persist: Base UI's root, its state kept through `@practic/persist`. The root's
 * own props, such as `disabled`, pass through.
 *
 * @param props - Root props. `initialValue`: Whether it starts open until a state is stored; closed by default.
 * `data-attr`: Attribute the open state persists under; without it, it stays local. `onOpenChange`: Called after each
 * change is stored. `children`: Its `Collapsible.Trigger` and `Collapsible.Panel`.
 */
function Root({ initialValue = false, 'data-key': key, 'data-attr': attr, onOpenChange, children, ...rootProps }: CollapsibleWidgetRootProps) {
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Collapsible.Root
          {...rootProps}
          open={value}
          onOpenChange={(next, details) => {
            setValue(next)
            onOpenChange?.(next, details)
          }}
        >
          {children}
        </Collapsible.Root>
      )}
    </Persist.Root>
  )
}

/** Props for the elements the `CollapsibleWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type CollapsibleWidgetOverrides = WidgetOverrides<{ Trigger: Collapsible.Trigger.Props; Panel: Collapsible.Panel.Props }>

export type CollapsibleWidgetProps = Omit<CollapsibleWidgetRootProps, 'children'> & {
  /** What the trigger shows, such as `Details`. */
  trigger: Collapsible.Trigger.Props['children']
  /** The panel's content. */
  children: Collapsible.Panel.Props['children']
  /** Props for the trigger and the panel. */
  overrides?: CollapsibleWidgetOverrides
}

/**
 * The common collapsible: a trigger and the panel it opens, whose open state can persist. The root's own props pass
 * through; any other arrangement composes `CollapsibleWidget.Root`.
 *
 * @param props - Collapsible props.
 */
function CollapsibleWidgetPreset({ trigger, children, overrides = {}, ...rootProps }: CollapsibleWidgetProps) {
  const { propsTrigger, propsPanel } = overrides
  return (
    <Root {...rootProps}>
      <Collapsible.Trigger {...widgetOverrideNoChildren<Collapsible.Trigger.Props>({}, propsTrigger)}>{trigger}</Collapsible.Trigger>
      <Collapsible.Panel {...widgetOverrideNoChildren<Collapsible.Panel.Props>({}, propsPanel)}>{children}</Collapsible.Panel>
    </Root>
  )
}

/**
 * A collapsible whose open state can persist: the preset (`<CollapsibleWidget trigger='Details'>…`), and `Root`, the
 * stored state, to compose with the styled `Collapsible.Trigger` and `Collapsible.Panel`.
 *
 * @example
 * <CollapsibleWidget.Root data-key='practic_app_details' data-attr='value'>
 *   <Collapsible.Trigger>Details</Collapsible.Trigger>
 *   <Collapsible.Panel>…</Collapsible.Panel>
 * </CollapsibleWidget.Root>
 */
export const CollapsibleWidget = Object.assign(CollapsibleWidgetPreset, { Root })

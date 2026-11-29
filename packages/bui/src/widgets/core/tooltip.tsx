import { Tooltip } from '@/components/base-ui/styled'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `TooltipWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type TooltipWidgetOverrides = WidgetOverrides<{
  Trigger: Tooltip.Trigger.Props
  Positioner: Tooltip.Positioner.Props
  Popup: Tooltip.Popup.Props
}>

export type TooltipWidgetProps = Omit<Tooltip.Root.Props, 'children'> & {
  /** What the element the tooltip describes shows, such as `Hover me`. */
  trigger: Tooltip.Trigger.Props['children']
  /** The tooltip's content. */
  children: Tooltip.Popup.Props['children']
  /**
   * Props for the trigger (its `render`, such as a link or a styled button, carries the tooltip on an existing control
   * without nesting it in another button), the positioner (its `side` and `sideOffset`) and the popup.
   */
  overrides?: TooltipWidgetOverrides
}

/**
 * Shows an element with a tooltip on hover and focus. The root's own props, such as `open` and `onOpenChange`, pass
 * through; any other arrangement composes the styled `Tooltip` parts.
 *
 * @param props - Tooltip props.
 */
export function TooltipWidget({ trigger, children, overrides = {}, ...rootProps }: TooltipWidgetProps) {
  const { propsTrigger, propsPositioner, propsPopup } = overrides
  return (
    <Tooltip.Root {...rootProps}>
      <Tooltip.Trigger {...widgetOverrideNoChildren<Tooltip.Trigger.Props>({}, propsTrigger)}>{trigger}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner {...widgetOverrideNoChildren<Tooltip.Positioner.Props>({}, propsPositioner)}>
          <Tooltip.Popup {...widgetOverrideNoChildren<Tooltip.Popup.Props>({}, propsPopup)}>{children}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

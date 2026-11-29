import { PreviewCard } from '@/components/base-ui/styled'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `PreviewCardWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type PreviewCardWidgetOverrides = WidgetOverrides<{
  Trigger: PreviewCard.Trigger.Props
  Positioner: PreviewCard.Positioner.Props
  Popup: PreviewCard.Popup.Props
}>

export type PreviewCardWidgetProps = Omit<PreviewCard.Root.Props, 'children'> &
  Pick<PreviewCard.Trigger.Props, 'href'> & {
    /** What the link shows, such as `Hover this link`. */
    trigger: PreviewCard.Trigger.Props['children']
    /** The preview of the linked content. */
    children: PreviewCard.Popup.Props['children']
    /** Props for the link, the positioner (4px from the link unless given) and the popup. */
    overrides?: PreviewCardWidgetOverrides
  }

/**
 * Shows a link that previews its target on hover. The root's own props, such as `open` and `onOpenChange`, pass
 * through; any other arrangement composes the styled `PreviewCard` parts.
 *
 * @param props - Preview card props. `href`: Where the link goes.
 */
export function PreviewCardWidget({ href, trigger, children, overrides = {}, ...rootProps }: PreviewCardWidgetProps) {
  const { propsTrigger, propsPositioner, propsPopup } = overrides
  return (
    <PreviewCard.Root {...rootProps}>
      <PreviewCard.Trigger {...widgetOverrideNoChildren<PreviewCard.Trigger.Props>({ href }, propsTrigger)}>{trigger}</PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner {...widgetOverrideNoChildren<PreviewCard.Positioner.Props>({ sideOffset: 4 }, propsPositioner)}>
          <PreviewCard.Popup {...widgetOverrideNoChildren<PreviewCard.Popup.Props>({}, propsPopup)}>{children}</PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  )
}

import { Popover } from '@/components/base-ui/styled'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `PopoverWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type PopoverWidgetOverrides = WidgetOverrides<{
  Trigger: Popover.Trigger.Props
  Positioner: Popover.Positioner.Props
  Popup: Popover.Popup.Props
  Title: Popover.Title.Props
  Description: Popover.Description.Props
}>

export type PopoverWidgetProps = Omit<Popover.Root.Props, 'children'> & {
  /** What the button that opens the popover shows, such as `Open popover`. */
  trigger: Popover.Trigger.Props['children']
  /** Heading of the popover, and its accessible name. */
  title?: Popover.Title.Props['children']
  /** Text below the title. */
  description?: Popover.Description.Props['children']
  /** Further content, below the description. */
  children?: Popover.Popup.Props['children']
  /** Props for the trigger, the positioner (4px from the trigger unless given), the popup, the title and the description. */
  overrides?: PopoverWidgetOverrides
}

/**
 * Shows a button that opens a popover anchored to it. The root's own props, such as `open`, `onOpenChange` and
 * `openOnHover`, pass through; any other arrangement composes the styled `Popover` parts.
 *
 * @param props - Popover props.
 */
export function PopoverWidget({ trigger, title, description, children, overrides = {}, ...rootProps }: PopoverWidgetProps) {
  const { propsTrigger, propsPositioner, propsPopup, propsTitle, propsDescription } = overrides
  return (
    <Popover.Root {...rootProps}>
      <Popover.Trigger {...widgetOverrideNoChildren<Popover.Trigger.Props>({}, propsTrigger)}>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner {...widgetOverrideNoChildren<Popover.Positioner.Props>({ sideOffset: 4 }, propsPositioner)}>
          <Popover.Popup {...widgetOverrideNoChildren<Popover.Popup.Props>({}, propsPopup)}>
            {title !== undefined && <Popover.Title {...widgetOverrideNoChildren<Popover.Title.Props>({}, propsTitle)}>{title}</Popover.Title>}
            {description !== undefined && (
              <Popover.Description {...widgetOverrideNoChildren<Popover.Description.Props>({}, propsDescription)}>{description}</Popover.Description>
            )}
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

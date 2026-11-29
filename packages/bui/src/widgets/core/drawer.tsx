import { Drawer } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `DrawerWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type DrawerWidgetOverrides = WidgetOverrides<{
  Trigger: Drawer.Trigger.Props
  Backdrop: Drawer.Backdrop.Props
  Viewport: Drawer.Viewport.Props
  Popup: Drawer.Popup.Props
  Title: Drawer.Title.Props
  Description: Drawer.Description.Props
  Close: Drawer.Close.Props
}>

export type DrawerWidgetProps = Omit<Drawer.Root.Props, 'children'> & {
  /** What the button that opens the drawer shows, such as `Open drawer`. */
  trigger: Drawer.Trigger.Props['children']
  /** Heading of the drawer, and its accessible name. */
  title: Drawer.Title.Props['children']
  /** Text below the title. */
  description?: Drawer.Description.Props['children']
  /** Further content, between the description and the close button. */
  children?: Drawer.Popup.Props['children']
  /** Wording of the drawer; its close button says `Close` unless given. */
  labels?: { close?: Drawer.Close.Props['children'] }
  /** Props for the trigger, the backdrop, the viewport, the popup, the title, the description and the close button. */
  overrides?: DrawerWidgetOverrides
}

/**
 * Shows a button that opens a drawer, dismissed by swiping it away or with its close button. The root's own props,
 * such as `open`, `onOpenChange` and `swipeDirection`, pass through; any other arrangement composes the styled `Drawer`
 * parts.
 *
 * @param props - Drawer props.
 */
export function DrawerWidget({ trigger, title, description, children, labels = {}, overrides = {}, ...rootProps }: DrawerWidgetProps) {
  const { close = 'Close' } = labels
  const { propsTrigger, propsBackdrop, propsViewport, propsPopup, propsTitle, propsDescription, propsClose } = overrides

  return (
    <Drawer.Root {...rootProps}>
      <Drawer.Trigger {...widgetOverrideNoChildren<Drawer.Trigger.Props>({}, propsTrigger)}>{trigger}</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop {...widgetOverride<Drawer.Backdrop.Props>({}, propsBackdrop)} />
        {/* the popup reads swipe state from the viewport, so it is required */}
        <Drawer.Viewport {...widgetOverrideNoChildren<Drawer.Viewport.Props>({}, propsViewport)}>
          <Drawer.Popup {...widgetOverrideNoChildren<Drawer.Popup.Props>({}, propsPopup)}>
            <Drawer.Title {...widgetOverrideNoChildren<Drawer.Title.Props>({}, propsTitle)}>{title}</Drawer.Title>
            {description !== undefined && (
              <Drawer.Description {...widgetOverrideNoChildren<Drawer.Description.Props>({}, propsDescription)}>{description}</Drawer.Description>
            )}
            {children}
            <Drawer.Close {...widgetOverrideNoChildren<Drawer.Close.Props>({}, propsClose)}>{close}</Drawer.Close>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

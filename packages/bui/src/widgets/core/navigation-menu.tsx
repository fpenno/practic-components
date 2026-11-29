import { NavigationMenu } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `NavigationMenuWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type NavigationMenuWidgetOverrides = WidgetOverrides<{
  List: NavigationMenu.List.Props
  Positioner: NavigationMenu.Positioner.Props
  Popup: NavigationMenu.Popup.Props
  Viewport: NavigationMenu.Viewport.Props
}>

/** A link of a navigation menu: where it goes and what it shows. */
export type NavigationMenuWidgetLink = Pick<NavigationMenu.Link.Props, 'href'> & { label: NavigationMenu.Link.Props['children'] }

/** One item of a navigation menu: a link, or a trigger opening a group of links. */
export type NavigationMenuWidgetItem =
  NavigationMenuWidgetLink | { label: NavigationMenu.Trigger.Props['children']; links: readonly NavigationMenuWidgetLink[] }

export type NavigationMenuWidgetProps = Omit<NavigationMenu.Root.Props, 'children'> & {
  /** The items, in order. */
  items: readonly NavigationMenuWidgetItem[]
  /** Props for the list, the positioner (4px from the list unless given), the popup and its viewport. */
  overrides?: NavigationMenuWidgetOverrides
}

/**
 * Shows site navigation whose groups open their links in a shared popup. The root's own props, such as `value`,
 * `onValueChange` and `orientation`, pass through; any other arrangement composes the styled `NavigationMenu` parts.
 *
 * @param props - Navigation menu props.
 */
export function NavigationMenuWidget({ items, overrides = {}, ...rootProps }: NavigationMenuWidgetProps) {
  const { propsList, propsPositioner, propsPopup, propsViewport } = overrides
  return (
    <NavigationMenu.Root {...rootProps}>
      <NavigationMenu.List {...widgetOverrideNoChildren<NavigationMenu.List.Props>({}, propsList)}>
        {items.map((item, index) => (
          <NavigationMenu.Item
            // items have no identity of their own (labels can be any node), and hold no state
            // eslint-disable-next-line @eslint-react/no-array-index-key
            key={index}
          >
            {'links' in item ? (
              <>
                <NavigationMenu.Trigger>{item.label}</NavigationMenu.Trigger>
                <NavigationMenu.Content>
                  {item.links.map((link, linkIndex) => (
                    <NavigationMenu.Link
                      // items have no identity of their own (labels can be any node), and hold no state
                      // eslint-disable-next-line @eslint-react/no-array-index-key
                      key={linkIndex}
                      href={link.href}
                    >
                      {link.label}
                    </NavigationMenu.Link>
                  ))}
                </NavigationMenu.Content>
              </>
            ) : (
              <NavigationMenu.Link href={item.href}>{item.label}</NavigationMenu.Link>
            )}
          </NavigationMenu.Item>
        ))}
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner {...widgetOverrideNoChildren<NavigationMenu.Positioner.Props>({ sideOffset: 4 }, propsPositioner)}>
          <NavigationMenu.Popup {...widgetOverrideNoChildren<NavigationMenu.Popup.Props>({}, propsPopup)}>
            <NavigationMenu.Viewport {...widgetOverride<NavigationMenu.Viewport.Props>({}, propsViewport)} />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  )
}

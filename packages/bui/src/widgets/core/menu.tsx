import { Menu } from '@/components/base-ui/styled'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** One entry of a menu: an item with its label, action and state, or `separator` for a dividing line. */
export type MenuWidgetEntry<ItemProps extends Menu.Item.Props = Menu.Item.Props> =
  (Pick<ItemProps, 'onClick' | 'disabled' | 'closeOnClick'> & { label: ItemProps['children'] }) | 'separator'

/** Props for the elements a menu preset places, applied after its own (bui's `WidgetOverrides`); menubars share it. */
export type MenuWidgetOverrides = WidgetOverrides<{ Trigger: Menu.Trigger.Props; Positioner: Menu.Positioner.Props; Popup: Menu.Popup.Props }>

export type MenuWidgetProps = Omit<Menu.Root.Props, 'children'> & {
  /** What the button that opens the menu shows, such as `Actions`. */
  trigger: Menu.Trigger.Props['children']
  /** The entries, in order. */
  items: readonly MenuWidgetEntry[]
  /** Props for the trigger, the positioner (4px from the trigger unless given) and the popup. */
  overrides?: MenuWidgetOverrides
}

/**
 * Renders a menu's entries inside its popup; menubars share it.
 *
 * @param props - Entries props.
 */
export function MenuWidgetEntries({ items }: Pick<MenuWidgetProps, 'items'>) {
  return items.map((entry, index) =>
    entry === 'separator' ? (
      <Menu.Separator
        // entries have no identity of their own (labels can be any node, separators are alike), and hold no state
        // eslint-disable-next-line @eslint-react/no-array-index-key
        key={index}
      />
    ) : (
      <Menu.Item
        // entries have no identity of their own (labels can be any node, separators are alike), and hold no state
        // eslint-disable-next-line @eslint-react/no-array-index-key
        key={index}
        onClick={entry.onClick}
        disabled={entry.disabled}
        closeOnClick={entry.closeOnClick}
      >
        {entry.label}
      </Menu.Item>
    ),
  )
}

/**
 * Renders a menu's trigger and its popup of entries inside a `Menu.Root`; menubars share it.
 *
 * @param props - Menu parts props.
 */
export function MenuWidgetParts({ trigger, items, overrides = {} }: Pick<MenuWidgetProps, 'trigger' | 'items' | 'overrides'>) {
  const { propsTrigger, propsPositioner, propsPopup } = overrides
  return (
    <>
      <Menu.Trigger {...widgetOverrideNoChildren<Menu.Trigger.Props>({}, propsTrigger)}>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner {...widgetOverrideNoChildren<Menu.Positioner.Props>({ sideOffset: 4 }, propsPositioner)}>
          <Menu.Popup {...widgetOverrideNoChildren<Menu.Popup.Props>({}, propsPopup)}>
            <MenuWidgetEntries items={items} />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </>
  )
}

/**
 * Shows a button that opens a menu of actions. The root's own props, such as `open`, `onOpenChange` and `modal`, pass
 * through; any other arrangement, such as groups, checkbox items or submenus, composes the styled `Menu` parts.
 *
 * @param props - Menu props.
 */
export function MenuWidget({ trigger, items, overrides, ...rootProps }: MenuWidgetProps) {
  return (
    <Menu.Root {...rootProps}>
      <MenuWidgetParts
        trigger={trigger}
        items={items}
        overrides={overrides}
      />
    </Menu.Root>
  )
}

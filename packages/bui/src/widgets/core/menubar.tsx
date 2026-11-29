import { Menu, Menubar } from '@/components/base-ui/styled'
import { MenuWidgetParts, type MenuWidgetEntry, type MenuWidgetOverrides } from './menu'

/** One menu of a menubar: what its trigger shows, and its entries. */
export type MenubarWidgetMenu = { label: Menu.Trigger.Props['children']; items: readonly MenuWidgetEntry[] }

export type MenubarWidgetProps = Omit<Menubar.Props, 'children'> & {
  /** The menus, in order. */
  menus: readonly MenubarWidgetMenu[]
  /** Props for each menu's trigger, positioner (4px from the trigger unless given) and popup. */
  overrides?: MenuWidgetOverrides
}

/**
 * Shows a menubar grouping menus that open on click and switch on hover. The menubar's own props, such as
 * `orientation` and `loopFocus`, pass through; any other arrangement composes the styled `Menubar` and `Menu` parts.
 *
 * @param props - Menubar props.
 */
export function MenubarWidget({ menus, overrides, ...menubarProps }: MenubarWidgetProps) {
  return (
    <Menubar {...menubarProps}>
      {menus.map((menu, index) => (
        <Menu.Root
          // menus have no identity of their own (labels can be any node), and their position is their place in the bar
          // eslint-disable-next-line @eslint-react/no-array-index-key
          key={index}
        >
          <MenuWidgetParts
            trigger={menu.label}
            items={menu.items}
            overrides={overrides}
          />
        </Menu.Root>
      ))}
    </Menubar>
  )
}

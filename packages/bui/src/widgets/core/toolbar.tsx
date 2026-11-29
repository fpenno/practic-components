import { Toolbar } from '@/components/base-ui/styled'
import { Fragment } from 'react'

/** A button of a toolbar, by the props of `Toolbar.Button`, such as `children`, `onClick` and `aria-pressed`. */
export type ToolbarWidgetButton = { button: Toolbar.Button.Props }

/** One item of a toolbar, by the props of the part it renders: a button, a group of buttons, a link, an input, or `separator`. */
export type ToolbarWidgetItem =
  | ToolbarWidgetButton
  | { group: Omit<Toolbar.Group.Props, 'children'>; items: readonly ToolbarWidgetButton[] }
  | { link: Toolbar.Link.Props }
  | { input: Toolbar.Input.Props }
  | 'separator'

export type ToolbarWidgetProps = Omit<Toolbar.Root.Props, 'children'> & {
  /** The items, in order. */
  items: readonly ToolbarWidgetItem[]
}

/**
 * Renders one toolbar item as its part.
 *
 * @param props - Item props.
 * @param props.item - The item.
 */
function ToolbarWidgetItemPart({ item }: { item: ToolbarWidgetItem }) {
  if (item === 'separator') return <Toolbar.Separator />
  if ('link' in item) return <Toolbar.Link {...item.link} />
  if ('input' in item) return <Toolbar.Input {...item.input} />
  if ('button' in item) return <Toolbar.Button {...item.button} />

  return (
    <Toolbar.Group {...item.group}>
      {item.items.map((button, index) => (
        // buttons have no identity of their own (labels can be any node), and hold no state
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <Fragment key={index}>
          <ToolbarWidgetItemPart item={button} />
        </Fragment>
      ))}
    </Toolbar.Group>
  )
}

/**
 * Shows a toolbar of buttons, groups, links and inputs, moved between with the arrow keys. The root's own props, such
 * as `orientation` and `loopFocus`, pass through.
 *
 * @param props - Toolbar props.
 */
export function ToolbarWidget({ items, ...rootProps }: ToolbarWidgetProps) {
  return (
    <Toolbar.Root {...rootProps}>
      {items.map((item, index) => (
        // items have no identity of their own (labels can be any node, separators are alike), and hold no state
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <Fragment key={index}>
          <ToolbarWidgetItemPart item={item} />
        </Fragment>
      ))}
    </Toolbar.Root>
  )
}

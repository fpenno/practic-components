import { ContextMenu } from '@/components/base-ui/styled'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { MenuWidgetEntry } from './menu'

/** Props for the elements the `ContextMenuWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type ContextMenuWidgetOverrides = WidgetOverrides<{
  Trigger: ContextMenu.Trigger.Props
  Positioner: ContextMenu.Positioner.Props
  Popup: ContextMenu.Popup.Props
}>

export type ContextMenuWidgetProps = Omit<ContextMenu.Root.Props, 'children'> & {
  /** The area that opens the menu on right-click or long press, such as `Right-click here`. */
  trigger: ContextMenu.Trigger.Props['children']
  /** The entries, in order. */
  items: readonly MenuWidgetEntry<ContextMenu.Item.Props>[]
  /** Props for the area, the positioner and the popup. */
  overrides?: ContextMenuWidgetOverrides
}

/**
 * Shows an area that opens a menu of actions on right-click or long press. The root's own props, such as `open` and
 * `onOpenChange`, pass through; any other arrangement composes the styled `ContextMenu` parts.
 *
 * @param props - Context menu props.
 */
export function ContextMenuWidget({ trigger, items, overrides = {}, ...rootProps }: ContextMenuWidgetProps) {
  const { propsTrigger, propsPositioner, propsPopup } = overrides
  return (
    <ContextMenu.Root {...rootProps}>
      <ContextMenu.Trigger {...widgetOverrideNoChildren<ContextMenu.Trigger.Props>({}, propsTrigger)}>{trigger}</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner {...widgetOverrideNoChildren<ContextMenu.Positioner.Props>({}, propsPositioner)}>
          <ContextMenu.Popup {...widgetOverrideNoChildren<ContextMenu.Popup.Props>({}, propsPopup)}>
            {items.map((entry, index) =>
              entry === 'separator' ? (
                <ContextMenu.Separator
                  // entries have no identity of their own (labels can be any node, separators are alike), and hold no state
                  // eslint-disable-next-line @eslint-react/no-array-index-key
                  key={index}
                />
              ) : (
                <ContextMenu.Item
                  // entries have no identity of their own (labels can be any node, separators are alike), and hold no state
                  // eslint-disable-next-line @eslint-react/no-array-index-key
                  key={index}
                  onClick={entry.onClick}
                  disabled={entry.disabled}
                  closeOnClick={entry.closeOnClick}
                >
                  {entry.label}
                </ContextMenu.Item>
              ),
            )}
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  )
}

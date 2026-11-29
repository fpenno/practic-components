import { ScrollArea } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { CSSProperties } from 'react'

/** Props for the elements the `ScrollAreaWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type ScrollAreaWidgetOverrides = WidgetOverrides<{
  Viewport: ScrollArea.Viewport.Props
  Content: ScrollArea.Content.Props
  Scrollbar: ScrollArea.Scrollbar.Props
  Thumb: ScrollArea.Thumb.Props
}>

export type ScrollAreaWidgetProps = Omit<ScrollArea.Root.Props, 'children'> & {
  /** The scrolling content. */
  children: ScrollArea.Content.Props['children']
  /** Lets the reader resize the area from its corner. */
  resizable?: boolean
  /** Props for the viewport, the content, the scrollbar (such as its `orientation`) and its thumb. */
  overrides?: ScrollAreaWidgetOverrides
}

// inline, so resizing works whichever theme styles the area
const resizableStyle: CSSProperties = { resize: 'both', overflow: 'hidden', minWidth: '8rem', minHeight: '4rem', maxWidth: '100%' }

/**
 * Shows content in an area with themed scrollbars. Its size comes from the root's own props, such as `style` and
 * `className`, which pass through; any other arrangement composes the styled `ScrollArea` parts.
 *
 * @param props - Scroll area props. `style`: Style of the area, merged over the resizing style.
 */
export function ScrollAreaWidget({ children, resizable = false, style, overrides = {}, ...rootProps }: ScrollAreaWidgetProps) {
  const { propsViewport, propsContent, propsScrollbar, propsThumb } = overrides
  return (
    <ScrollArea.Root
      {...rootProps}
      style={resizable ? { ...resizableStyle, ...style } : style}
    >
      <ScrollArea.Viewport {...widgetOverrideNoChildren<ScrollArea.Viewport.Props>({}, propsViewport)}>
        <ScrollArea.Content {...widgetOverrideNoChildren<ScrollArea.Content.Props>({}, propsContent)}>{children}</ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar {...widgetOverrideNoChildren<ScrollArea.Scrollbar.Props>({}, propsScrollbar)}>
        <ScrollArea.Thumb {...widgetOverride<ScrollArea.Thumb.Props>({}, propsThumb)} />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  )
}

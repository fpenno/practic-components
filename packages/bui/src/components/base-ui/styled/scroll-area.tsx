import { cn } from '@/lib/utils'
import { ScrollArea as ScrollAreaComp } from '@base-ui/react/scroll-area'

export const ScrollAreaRootCss = (props: ScrollAreaComp.Root.Props) => (
  <ScrollAreaComp.Root
    {...props}
    className={cn('ScrollAreaRoot', props.className)}
  />
)
export const ScrollAreaViewportCss = (props: ScrollAreaComp.Viewport.Props) => (
  <ScrollAreaComp.Viewport
    {...props}
    className={cn('ScrollAreaViewport', props.className)}
  />
)
export const ScrollAreaScrollbarCss = (props: ScrollAreaComp.Scrollbar.Props) => (
  <ScrollAreaComp.Scrollbar
    {...props}
    className={cn('ScrollAreaScrollbar', props.className)}
  />
)
export const ScrollAreaContentCss = (props: ScrollAreaComp.Content.Props) => (
  <ScrollAreaComp.Content
    {...props}
    className={cn('ScrollAreaContent', props.className)}
  />
)
export const ScrollAreaThumbCss = (props: ScrollAreaComp.Thumb.Props) => (
  <ScrollAreaComp.Thumb
    {...props}
    className={cn('ScrollAreaThumb', props.className)}
  />
)
export const ScrollAreaCornerCss = (props: ScrollAreaComp.Corner.Props) => (
  <ScrollAreaComp.Corner
    {...props}
    className={cn('ScrollAreaCorner', props.className)}
  />
)

export namespace ScrollArea {
  export const Root = ScrollAreaRootCss

  export namespace Root {
    export type State = ScrollAreaComp.Root.State
    export type Props = ScrollAreaComp.Root.Props
  }

  export const Viewport = ScrollAreaViewportCss

  export namespace Viewport {
    export type Props = ScrollAreaComp.Viewport.Props
    export type State = ScrollAreaComp.Viewport.State
  }

  export const Scrollbar = ScrollAreaScrollbarCss

  export namespace Scrollbar {
    export type State = ScrollAreaComp.Scrollbar.State
    export type Props = ScrollAreaComp.Scrollbar.Props
  }

  export const Content = ScrollAreaContentCss

  export namespace Content {
    export type State = ScrollAreaComp.Content.State
    export type Props = ScrollAreaComp.Content.Props
  }

  export const Thumb = ScrollAreaThumbCss

  export namespace Thumb {
    export type State = ScrollAreaComp.Thumb.State
    export type Props = ScrollAreaComp.Thumb.Props
  }

  export const Corner = ScrollAreaCornerCss

  export namespace Corner {
    export type State = ScrollAreaComp.Corner.State
    export type Props = ScrollAreaComp.Corner.Props
  }
}

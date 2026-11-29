import { cn } from '@/lib/utils'
import { Toolbar as ToolbarComp } from '@base-ui/react/toolbar'

export const ToolbarSeparatorCss = (props: ToolbarComp.Separator.Props) => (
  <ToolbarComp.Separator
    {...props}
    className={cn('ToolbarSeparator', props.className)}
  />
)
export const ToolbarRootCss = (props: ToolbarComp.Root.Props) => (
  <ToolbarComp.Root
    {...props}
    className={cn('ToolbarRoot', props.className)}
  />
)
export const ToolbarGroupCss = (props: ToolbarComp.Group.Props) => (
  <ToolbarComp.Group
    {...props}
    className={cn('ToolbarGroup', props.className)}
  />
)
export const ToolbarButtonCss = (props: ToolbarComp.Button.Props) => (
  <ToolbarComp.Button
    {...props}
    className={cn('ToolbarButton', props.className)}
  />
)
export const ToolbarLinkCss = (props: ToolbarComp.Link.Props) => (
  <ToolbarComp.Link
    {...props}
    className={cn('ToolbarLink', props.className)}
  />
)
export const ToolbarInputCss = (props: ToolbarComp.Input.Props) => (
  <ToolbarComp.Input
    {...props}
    className={cn('ToolbarInput', props.className)}
  />
)

export namespace Toolbar {
  export const Separator = ToolbarSeparatorCss

  export namespace Separator {
    export type State = ToolbarComp.Separator.State
    export type Props = ToolbarComp.Separator.Props
  }

  export const Root = ToolbarRootCss

  export namespace Root {
    export type ItemMetadata = ToolbarComp.Root.ItemMetadata
    export type Orientation = ToolbarComp.Root.Orientation
    export type State = ToolbarComp.Root.State
    export type Props = ToolbarComp.Root.Props
  }

  export const Group = ToolbarGroupCss

  export namespace Group {
    export type State = ToolbarComp.Group.State
    export type Props = ToolbarComp.Group.Props
  }

  export const Button = ToolbarButtonCss

  export namespace Button {
    export type State = ToolbarComp.Button.State
    export type Props = ToolbarComp.Button.Props
  }

  export const Link = ToolbarLinkCss

  export namespace Link {
    export type State = ToolbarComp.Link.State
    export type Props = ToolbarComp.Link.Props
  }

  export const Input = ToolbarInputCss

  export namespace Input {
    export type State = ToolbarComp.Input.State
    export type Props = ToolbarComp.Input.Props
  }
}

import { cn } from '@/lib/utils'
import { Tabs as TabsComp } from '@base-ui/react/tabs'

export const TabsRootCss = (props: TabsComp.Root.Props) => (
  <TabsComp.Root
    {...props}
    className={cn('TabsRoot', props.className)}
  />
)
export const TabsTabCss = (props: TabsComp.Tab.Props) => (
  <TabsComp.Tab
    {...props}
    className={cn('TabsTab', props.className)}
  />
)
export const TabsIndicatorCss = (props: TabsComp.Indicator.Props) => (
  <TabsComp.Indicator
    {...props}
    className={cn('TabsIndicator', props.className)}
  />
)
export const TabsPanelCss = (props: TabsComp.Panel.Props) => (
  <TabsComp.Panel
    {...props}
    className={cn('TabsPanel', props.className)}
  />
)
export const TabsListCss = (props: TabsComp.List.Props) => (
  <TabsComp.List
    {...props}
    className={cn('TabsList', props.className)}
  />
)

export namespace Tabs {
  export const Root = TabsRootCss

  export namespace Root {
    export type State = TabsComp.Root.State
    export type Props = TabsComp.Root.Props
    export type Orientation = TabsComp.Root.Orientation
    export type ChangeEventReason = TabsComp.Root.ChangeEventReason
    export type ChangeEventDetails = TabsComp.Root.ChangeEventDetails
  }

  export const Tab = TabsTabCss

  export namespace Tab {
    export type Value = TabsComp.Tab.Value
    export type ActivationDirection = TabsComp.Tab.ActivationDirection
    export type Position = TabsComp.Tab.Position
    export type Size = TabsComp.Tab.Size
    export type Metadata = TabsComp.Tab.Metadata
    export type State = TabsComp.Tab.State
    export type Props = TabsComp.Tab.Props
  }

  export const Indicator = TabsIndicatorCss

  export namespace Indicator {
    export type State = TabsComp.Indicator.State
    export type Props = TabsComp.Indicator.Props
  }

  export const Panel = TabsPanelCss

  export namespace Panel {
    export type Metadata = TabsComp.Panel.Metadata
    export type State = TabsComp.Panel.State
    export type Props = TabsComp.Panel.Props
  }

  export const List = TabsListCss

  export namespace List {
    export type State = TabsComp.List.State
    export type Props = TabsComp.List.Props
  }
}

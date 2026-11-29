import { cn } from '@/lib/utils'
import { Collapsible as CollapsibleComp } from '@base-ui/react/collapsible'

export const CollapsibleRootCss = (props: CollapsibleComp.Root.Props) => (
  <CollapsibleComp.Root
    {...props}
    className={cn('CollapsibleRoot', props.className)}
  />
)
export const CollapsibleTriggerCss = (props: CollapsibleComp.Trigger.Props) => (
  <CollapsibleComp.Trigger
    {...props}
    className={cn('CollapsibleTrigger', props.className)}
  />
)
export const CollapsiblePanelCss = (props: CollapsibleComp.Panel.Props) => (
  <CollapsibleComp.Panel
    {...props}
    className={cn('CollapsiblePanel', props.className)}
  />
)

export namespace Collapsible {
  export const Root = CollapsibleRootCss

  export namespace Root {
    export type State = CollapsibleComp.Root.State
    export type Props = CollapsibleComp.Root.Props
    export type ChangeEventReason = CollapsibleComp.Root.ChangeEventReason
    export type ChangeEventDetails = CollapsibleComp.Root.ChangeEventDetails
  }

  export const Trigger = CollapsibleTriggerCss

  export namespace Trigger {
    export type State = CollapsibleComp.Trigger.State
    export type Props = CollapsibleComp.Trigger.Props
  }

  export const Panel = CollapsiblePanelCss

  export namespace Panel {
    export type State = CollapsibleComp.Panel.State
    export type Props = CollapsibleComp.Panel.Props
  }
}

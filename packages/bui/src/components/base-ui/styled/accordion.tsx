import { cn } from '@/lib/utils'
import { Accordion as AccordionComp } from '@base-ui/react/accordion'

export const AccordionRootCss = (props: AccordionComp.Root.Props) => (
  <AccordionComp.Root
    {...props}
    className={cn('AccordionRoot', props.className)}
  />
)
export const AccordionItemCss = (props: AccordionComp.Item.Props) => (
  <AccordionComp.Item
    {...props}
    className={cn('AccordionItem', props.className)}
  />
)
export const AccordionHeaderCss = (props: AccordionComp.Header.Props) => (
  <AccordionComp.Header
    {...props}
    className={cn('AccordionHeader', props.className)}
  />
)
export const AccordionTriggerCss = (props: AccordionComp.Trigger.Props) => (
  <AccordionComp.Trigger
    {...props}
    className={cn('AccordionTrigger', props.className)}
  />
)
export const AccordionPanelCss = (props: AccordionComp.Panel.Props) => (
  <AccordionComp.Panel
    {...props}
    className={cn('AccordionPanel', props.className)}
  />
)

export namespace Accordion {
  export const Root = AccordionRootCss

  export namespace Root {
    export type Value = AccordionComp.Root.Value
    export type State = AccordionComp.Root.State
    export type Props = AccordionComp.Root.Props
    export type ChangeEventReason = AccordionComp.Root.ChangeEventReason
    export type ChangeEventDetails = AccordionComp.Root.ChangeEventDetails
  }

  export const Item = AccordionItemCss

  export namespace Item {
    export type State = AccordionComp.Item.State
    export type Props = AccordionComp.Item.Props
    export type ChangeEventReason = AccordionComp.Item.ChangeEventReason
    export type ChangeEventDetails = AccordionComp.Item.ChangeEventDetails
  }

  export const Header = AccordionHeaderCss

  export namespace Header {
    export type State = AccordionComp.Header.State
    export type Props = AccordionComp.Header.Props
  }

  export const Trigger = AccordionTriggerCss

  export namespace Trigger {
    export type State = AccordionComp.Trigger.State
    export type Props = AccordionComp.Trigger.Props
  }

  export const Panel = AccordionPanelCss

  export namespace Panel {
    export type State = AccordionComp.Panel.State
    export type Props = AccordionComp.Panel.Props
  }
}

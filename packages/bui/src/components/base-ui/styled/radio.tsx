import { cn } from '@/lib/utils'
import { Radio as RadioComp } from '@base-ui/react/radio'

export const RadioRootCss = (props: RadioComp.Root.Props) => (
  <RadioComp.Root
    {...props}
    className={cn('RadioRoot', props.className)}
  />
)
export const RadioIndicatorCss = (props: RadioComp.Indicator.Props) => (
  <RadioComp.Indicator
    {...props}
    className={cn('RadioIndicator', props.className)}
  />
)

export namespace Radio {
  export const Root = RadioRootCss

  export namespace Root {
    export type State = RadioComp.Root.State
    export type Props = RadioComp.Root.Props
  }

  export const Indicator = RadioIndicatorCss

  export namespace Indicator {
    export type Props = RadioComp.Indicator.Props
    export type State = RadioComp.Indicator.State
  }
}

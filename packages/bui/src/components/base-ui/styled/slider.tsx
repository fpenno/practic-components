import { cn } from '@/lib/utils'
import { Slider as SliderComp } from '@base-ui/react/slider'

export const SliderRootCss = <Value extends number | readonly number[] = number | readonly number[]>(props: SliderComp.Root.Props<Value>) => (
  <SliderComp.Root
    {...props}
    className={cn('SliderRoot', props.className)}
  />
)
export const SliderLabelCss = (props: SliderComp.Label.Props) => (
  <SliderComp.Label
    {...props}
    className={cn('SliderLabel', props.className)}
  />
)
export const SliderValueCss = (props: SliderComp.Value.Props) => (
  <SliderComp.Value
    {...props}
    className={cn('SliderValue', props.className)}
  />
)
export const SliderControlCss = (props: SliderComp.Control.Props) => (
  <SliderComp.Control
    {...props}
    className={cn('SliderControl', props.className)}
  />
)
export const SliderTrackCss = (props: SliderComp.Track.Props) => (
  <SliderComp.Track
    {...props}
    className={cn('SliderTrack', props.className)}
  />
)
export const SliderThumbCss = (props: SliderComp.Thumb.Props) => (
  <SliderComp.Thumb
    {...props}
    className={cn('SliderThumb', props.className)}
  />
)
export const SliderIndicatorCss = (props: SliderComp.Indicator.Props) => (
  <SliderComp.Indicator
    {...props}
    className={cn('SliderIndicator', props.className)}
  />
)

export namespace Slider {
  export const Root = SliderRootCss

  export namespace Root {
    export type State = SliderComp.Root.State
    export type Props<Value extends number | readonly number[] = number | readonly number[]> = SliderComp.Root.Props<Value>
    export type ChangeEventReason = SliderComp.Root.ChangeEventReason
    export type ChangeEventDetails = SliderComp.Root.ChangeEventDetails
    export type CommitEventReason = SliderComp.Root.CommitEventReason
    export type CommitEventDetails = SliderComp.Root.CommitEventDetails
  }

  export const Label = SliderLabelCss

  export namespace Label {
    export type State = SliderComp.Label.State
    export type Props = SliderComp.Label.Props
  }

  export const Value = SliderValueCss

  export namespace Value {
    export type State = SliderComp.Value.State
    export type Props = SliderComp.Value.Props
  }

  export const Control = SliderControlCss

  export namespace Control {
    export type State = SliderComp.Control.State
    export type Props = SliderComp.Control.Props
  }

  export const Track = SliderTrackCss

  export namespace Track {
    export type State = SliderComp.Track.State
    export type Props = SliderComp.Track.Props
  }

  export const Thumb = SliderThumbCss

  export namespace Thumb {
    export type State = SliderComp.Thumb.State
    export type Props = SliderComp.Thumb.Props
  }

  export const Indicator = SliderIndicatorCss

  export namespace Indicator {
    export type State = SliderComp.Indicator.State
    export type Props = SliderComp.Indicator.Props
  }
}

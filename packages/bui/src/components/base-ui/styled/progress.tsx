import { cn } from '@/lib/utils'
import { Progress as ProgressComp } from '@base-ui/react/progress'

export const ProgressRootCss = (props: ProgressComp.Root.Props) => (
  <ProgressComp.Root
    {...props}
    className={cn('ProgressRoot', props.className)}
  />
)
export const ProgressTrackCss = (props: ProgressComp.Track.Props) => (
  <ProgressComp.Track
    {...props}
    className={cn('ProgressTrack', props.className)}
  />
)
export const ProgressIndicatorCss = (props: ProgressComp.Indicator.Props) => (
  <ProgressComp.Indicator
    {...props}
    className={cn('ProgressIndicator', props.className)}
  />
)
export const ProgressValueCss = (props: ProgressComp.Value.Props) => (
  <ProgressComp.Value
    {...props}
    className={cn('ProgressValue', props.className)}
  />
)
export const ProgressLabelCss = (props: ProgressComp.Label.Props) => (
  <ProgressComp.Label
    {...props}
    className={cn('ProgressLabel', props.className)}
  />
)

export namespace Progress {
  export const Root = ProgressRootCss

  export namespace Root {
    export type State = ProgressComp.Root.State
    export type Props = ProgressComp.Root.Props
  }

  export const Track = ProgressTrackCss

  export namespace Track {
    export type State = ProgressComp.Track.State
    export type Props = ProgressComp.Track.Props
  }

  export const Indicator = ProgressIndicatorCss

  export namespace Indicator {
    export type State = ProgressComp.Indicator.State
    export type Props = ProgressComp.Indicator.Props
  }

  export const Value = ProgressValueCss

  export namespace Value {
    export type State = ProgressComp.Value.State
    export type Props = ProgressComp.Value.Props
  }

  export const Label = ProgressLabelCss

  export namespace Label {
    export type State = ProgressComp.Label.State
    export type Props = ProgressComp.Label.Props
  }
}

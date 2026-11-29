import { cn } from '@/lib/utils'
import { Meter as MeterComp } from '@base-ui/react/meter'

export const MeterRootCss = (props: MeterComp.Root.Props) => (
  <MeterComp.Root
    {...props}
    className={cn('MeterRoot', props.className)}
  />
)
export const MeterTrackCss = (props: MeterComp.Track.Props) => (
  <MeterComp.Track
    {...props}
    className={cn('MeterTrack', props.className)}
  />
)
export const MeterIndicatorCss = (props: MeterComp.Indicator.Props) => (
  <MeterComp.Indicator
    {...props}
    className={cn('MeterIndicator', props.className)}
  />
)
export const MeterValueCss = (props: MeterComp.Value.Props) => (
  <MeterComp.Value
    {...props}
    className={cn('MeterValue', props.className)}
  />
)
export const MeterLabelCss = (props: MeterComp.Label.Props) => (
  <MeterComp.Label
    {...props}
    className={cn('MeterLabel', props.className)}
  />
)

export namespace Meter {
  export const Root = MeterRootCss

  export namespace Root {
    export type State = MeterComp.Root.State
    export type Props = MeterComp.Root.Props
  }

  export const Track = MeterTrackCss

  export namespace Track {
    export type State = MeterComp.Track.State
    export type Props = MeterComp.Track.Props
  }

  export const Indicator = MeterIndicatorCss

  export namespace Indicator {
    export type State = MeterComp.Indicator.State
    export type Props = MeterComp.Indicator.Props
  }

  export const Value = MeterValueCss

  export namespace Value {
    export type State = MeterComp.Value.State
    export type Props = MeterComp.Value.Props
  }

  export const Label = MeterLabelCss

  export namespace Label {
    export type State = MeterComp.Label.State
    export type Props = MeterComp.Label.Props
  }
}

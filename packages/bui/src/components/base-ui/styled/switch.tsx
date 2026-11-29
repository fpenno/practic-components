import { cn } from '@/lib/utils'
import { Switch as SwitchComp } from '@base-ui/react/switch'

export const SwitchRootCss = (props: SwitchComp.Root.Props) => (
  <SwitchComp.Root
    {...props}
    className={cn('SwitchRoot', props.className)}
  />
)
export const SwitchThumbCss = (props: SwitchComp.Thumb.Props) => (
  <SwitchComp.Thumb
    {...props}
    className={cn('SwitchThumb', props.className)}
  />
)

export namespace Switch {
  export const Root = SwitchRootCss

  export namespace Root {
    export type State = SwitchComp.Root.State
    export type Props = SwitchComp.Root.Props
    export type ChangeEventReason = SwitchComp.Root.ChangeEventReason
    export type ChangeEventDetails = SwitchComp.Root.ChangeEventDetails
  }

  export const Thumb = SwitchThumbCss

  export namespace Thumb {
    export type Props = SwitchComp.Thumb.Props
    export type State = SwitchComp.Thumb.State
  }
}

import { cn } from '@/lib/utils'
import { Toggle as ToggleComp } from '@base-ui/react/toggle'

export const ToggleCss = (props: ToggleComp.Props) => (
  <ToggleComp
    {...props}
    className={cn('Toggle', props.className)}
  />
)

export { ToggleCss as Toggle }

export namespace Toggle {
  export type State = ToggleComp.State
  export type Props = ToggleComp.Props
  export type ChangeEventReason = ToggleComp.ChangeEventReason
  export type ChangeEventDetails = ToggleComp.ChangeEventDetails
}

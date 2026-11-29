import { cn } from '@/lib/utils'
import { ToggleGroup as ToggleGroupComp } from '@base-ui/react/toggle-group'

export const ToggleGroupCss = <Value extends string = string>(props: ToggleGroupComp.Props<Value>) => (
  <ToggleGroupComp
    {...props}
    className={cn('ToggleGroup', props.className)}
  />
)

export { ToggleGroupCss as ToggleGroup }

export namespace ToggleGroup {
  export type State = ToggleGroupComp.State
  export type Props<Value extends string = string> = ToggleGroupComp.Props<Value>
  export type ChangeEventReason = ToggleGroupComp.ChangeEventReason
  export type ChangeEventDetails = ToggleGroupComp.ChangeEventDetails
}

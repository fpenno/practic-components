import { cn } from '@/lib/utils'
import { Separator as SeparatorComp } from '@base-ui/react/separator'

export const SeparatorCss = (props: SeparatorComp.Props) => (
  <SeparatorComp
    {...props}
    className={cn('Separator', props.className)}
  />
)

export { SeparatorCss as Separator }

export namespace Separator {
  export type Props = SeparatorComp.Props
  export type State = SeparatorComp.State
}

import { cn } from '@/lib/utils'
import { Button as ButtonComp } from '@base-ui/react/button'

export const ButtonCss = (props: ButtonComp.Props) => (
  <ButtonComp
    {...props}
    className={cn('Button', props.className)}
  />
)

export { ButtonCss as Button }

export namespace Button {
  export type State = ButtonComp.State
  export type Props = ButtonComp.Props
}

import { cn } from '@/lib/utils'
import { Menubar as MenubarComp } from '@base-ui/react/menubar'

export const MenubarCss = (props: MenubarComp.Props) => (
  <MenubarComp
    {...props}
    className={cn('Menubar', props.className)}
  />
)

export { MenubarCss as Menubar }

export namespace Menubar {
  export type State = MenubarComp.State
  export type Props = MenubarComp.Props
}

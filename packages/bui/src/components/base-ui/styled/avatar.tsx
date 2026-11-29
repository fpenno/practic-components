import { cn } from '@/lib/utils'
import { Avatar as AvatarComp } from '@base-ui/react/avatar'

export const AvatarRootCss = (props: AvatarComp.Root.Props) => (
  <AvatarComp.Root
    {...props}
    className={cn('AvatarRoot', props.className)}
  />
)
export const AvatarImageCss = (props: AvatarComp.Image.Props) => (
  <AvatarComp.Image
    {...props}
    className={cn('AvatarImage', props.className)}
  />
)
export const AvatarFallbackCss = (props: AvatarComp.Fallback.Props) => (
  <AvatarComp.Fallback
    {...props}
    className={cn('AvatarFallback', props.className)}
  />
)

export namespace Avatar {
  export const Root = AvatarRootCss

  export namespace Root {
    export type State = AvatarComp.Root.State
    export type Props = AvatarComp.Root.Props
  }

  export const Image = AvatarImageCss

  export namespace Image {
    export type State = AvatarComp.Image.State
    export type Props = AvatarComp.Image.Props
  }

  export const Fallback = AvatarFallbackCss

  export namespace Fallback {
    export type State = AvatarComp.Fallback.State
    export type Props = AvatarComp.Fallback.Props
  }
}

import { Avatar } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `AvatarWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type AvatarWidgetOverrides = WidgetOverrides<{ Image: Avatar.Image.Props; Fallback: Avatar.Fallback.Props }>

export type AvatarWidgetProps = Omit<Avatar.Root.Props, 'children'> &
  Pick<Avatar.Image.Props, 'src' | 'alt'> & {
    /** Shown while the image loads, or if it fails, such as initials. */
    fallback: Avatar.Fallback.Props['children']
    /** Props for the image and the fallback, such as the fallback's `delay`. */
    overrides?: AvatarWidgetOverrides
  }

/**
 * Shows an image avatar that falls back, such as to initials, while the image loads or if it fails. The root's own
 * props pass through; any other arrangement composes the styled `Avatar` parts.
 *
 * @param props - Avatar props. `src`: Address of the image. `alt`: Description of the image.
 */
export function AvatarWidget({ src, alt, fallback, overrides = {}, ...rootProps }: AvatarWidgetProps) {
  const { propsImage, propsFallback } = overrides
  return (
    <Avatar.Root {...rootProps}>
      <Avatar.Image {...widgetOverride<Avatar.Image.Props>({ src, alt }, propsImage)} />
      <Avatar.Fallback {...widgetOverrideNoChildren<Avatar.Fallback.Props>({}, propsFallback)}>{fallback}</Avatar.Fallback>
    </Avatar.Root>
  )
}

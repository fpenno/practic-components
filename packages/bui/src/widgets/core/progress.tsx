import { Progress } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `ProgressWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type ProgressWidgetOverrides = WidgetOverrides<{
  Label: Progress.Label.Props
  Track: Progress.Track.Props
  Indicator: Progress.Indicator.Props
}>

export type ProgressWidgetProps = Omit<Progress.Root.Props, 'children'> & {
  /** What is in progress, such as `Uploading`. */
  label: Progress.Label.Props['children']
  /** Props for the label, the track and the indicator. */
  overrides?: ProgressWidgetOverrides
}

/**
 * Shows a labelled progress bar; a `null` value shows it as indeterminate. The root's own props, such as `value`,
 * `min`, `max` and `format`, pass through; any other arrangement composes the styled `Progress` parts.
 *
 * @param props - Progress props.
 */
export function ProgressWidget({ label, overrides = {}, ...rootProps }: ProgressWidgetProps) {
  const { propsLabel, propsTrack, propsIndicator } = overrides
  return (
    <Progress.Root {...rootProps}>
      <Progress.Label {...widgetOverrideNoChildren<Progress.Label.Props>({}, propsLabel)}>{label}</Progress.Label>
      <Progress.Track {...widgetOverrideNoChildren<Progress.Track.Props>({}, propsTrack)}>
        <Progress.Indicator {...widgetOverride<Progress.Indicator.Props>({}, propsIndicator)} />
      </Progress.Track>
    </Progress.Root>
  )
}

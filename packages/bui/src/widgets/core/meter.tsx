import { Meter } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'

/** Props for the elements the `MeterWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type MeterWidgetOverrides = WidgetOverrides<{ Label: Meter.Label.Props; Track: Meter.Track.Props; Indicator: Meter.Indicator.Props }>

export type MeterWidgetProps = Omit<Meter.Root.Props, 'children'> & {
  /** What the meter measures, such as `Storage`. */
  label: Meter.Label.Props['children']
  /** Props for the label, the track and the indicator. */
  overrides?: MeterWidgetOverrides
}

/**
 * Shows a labelled meter for a value within a known range. The root's own props, such as `value`,
 * `min`, `max` and `format`, pass through; any other arrangement composes the styled `Meter` parts.
 *
 * @param props - Meter props.
 */
export function MeterWidget({ label, overrides = {}, ...rootProps }: MeterWidgetProps) {
  const { propsLabel, propsTrack, propsIndicator } = overrides
  return (
    <Meter.Root {...rootProps}>
      <Meter.Label {...widgetOverrideNoChildren<Meter.Label.Props>({}, propsLabel)}>{label}</Meter.Label>
      <Meter.Track {...widgetOverrideNoChildren<Meter.Track.Props>({}, propsTrack)}>
        <Meter.Indicator {...widgetOverride<Meter.Indicator.Props>({}, propsIndicator)} />
      </Meter.Track>
    </Meter.Root>
  )
}

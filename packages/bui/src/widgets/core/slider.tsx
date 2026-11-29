import { Slider } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { PersistedWidgetProps } from './widget-props'

export type SliderWidgetRootProps = PersistedWidgetProps<Slider.Root.Props<number>, number, 'value' | 'defaultValue'> &
  Pick<Slider.Root.Props<number>, 'children'>

/**
 * A slider whose value can persist: Base UI's root, its value kept through `@practic/persist`. The root's own props,
 * such as `min`, `max`, `step` and `format`, pass through.
 *
 * @param props - Root props. `initialValue`: Value shown until one is stored; `min`, or 0, by default. `data-attr`:
 * Attribute the value persists under; without it, the value stays local. `onValueChange`: Called after each change is
 * stored. `children`: The styled `Slider` parts: `Control`, `Track`, `Indicator`, `Thumb`, `Value`.
 */
function Root({ initialValue, 'data-key': key, 'data-attr': attr, onValueChange, children, ...rootProps }: SliderWidgetRootProps) {
  return (
    <Persist.Root
      data-key={key}
      data-attr={attr}
      initialValue={initialValue ?? rootProps.min ?? 0}
    >
      {({ value, setValue }) => (
        <Slider.Root
          {...rootProps}
          value={value}
          onValueChange={(next, details) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {children}
        </Slider.Root>
      )}
    </Persist.Root>
  )
}

/** Props for the elements the `SliderWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type SliderWidgetOverrides = WidgetOverrides<{
  Control: Slider.Control.Props
  Track: Slider.Track.Props
  Indicator: Slider.Indicator.Props
  Thumb: Slider.Thumb.Props
}>

export type SliderWidgetProps = Omit<SliderWidgetRootProps, 'children'> & {
  /** Accessible name of the thumb, such as `Volume`. */
  label: NonNullable<Slider.Thumb.Props['aria-label']>
  /** Props for the control, the track, the indicator and the thumb. */
  overrides?: SliderWidgetOverrides
}

/**
 * The common slider: one thumb on its track, whose value can persist. The root's own props pass through; any other
 * arrangement composes `SliderWidget.Root`.
 *
 * @param props - Slider props.
 */
function SliderWidgetPreset({ label, overrides = {}, ...rootProps }: SliderWidgetProps) {
  const { propsControl, propsTrack, propsIndicator, propsThumb } = overrides
  return (
    <Root {...rootProps}>
      <Slider.Control {...widgetOverrideNoChildren<Slider.Control.Props>({}, propsControl)}>
        <Slider.Track {...widgetOverrideNoChildren<Slider.Track.Props>({}, propsTrack)}>
          <Slider.Indicator {...widgetOverride<Slider.Indicator.Props>({}, propsIndicator)} />
          <Slider.Thumb {...widgetOverride<Slider.Thumb.Props>({ 'aria-label': label }, propsThumb)} />
        </Slider.Track>
      </Slider.Control>
    </Root>
  )
}

/**
 * A slider whose value can persist: the preset (`<SliderWidget label='Volume' />`), and `Root`, the stored value, to
 * compose with the styled `Slider` parts.
 *
 * @example
 * <SliderWidget.Root data-key='practic_app_volume' data-attr='value'>
 *   <Slider.Value />
 *   <Slider.Control>
 *     <Slider.Track>
 *       <Slider.Indicator />
 *       <Slider.Thumb aria-label='Volume' />
 *     </Slider.Track>
 *   </Slider.Control>
 * </SliderWidget.Root>
 */
export const SliderWidget = Object.assign(SliderWidgetPreset, { Root })

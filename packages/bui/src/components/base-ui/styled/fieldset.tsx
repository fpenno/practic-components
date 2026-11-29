import { cn } from '@/lib/utils'
import { Fieldset as FieldsetComp } from '@base-ui/react/fieldset'

export const FieldsetRootCss = (props: FieldsetComp.Root.Props) => (
  <FieldsetComp.Root
    {...props}
    className={cn('FieldsetRoot', props.className)}
  />
)
export const FieldsetLegendCss = (props: FieldsetComp.Legend.Props) => (
  <FieldsetComp.Legend
    {...props}
    className={cn('FieldsetLegend', props.className)}
  />
)

export namespace Fieldset {
  export const Root = FieldsetRootCss

  export namespace Root {
    export type State = FieldsetComp.Root.State
    export type Props = FieldsetComp.Root.Props
  }

  export const Legend = FieldsetLegendCss

  export namespace Legend {
    export type State = FieldsetComp.Legend.State
    export type Props = FieldsetComp.Legend.Props
  }
}

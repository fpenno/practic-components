import { Accordion } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { type PersistedWidgetProps } from './widget-props'
import { useWidgetValueOffered, useWidgetValues, widgetValuesOffered } from './widget-values'

export type AccordionWidgetRootProps<T extends string> = PersistedWidgetProps<Accordion.Root.Props, T[], 'value' | 'defaultValue'> &
  Pick<Accordion.Root.Props, 'children'>

/**
 * An accordion whose open sections can persist: Base UI's root, its value kept through `@practic/persist`. Sections
 * that are gone read as closed. The root's own props, such as `multiple` and `disabled`, pass through.
 *
 * @param props - Root props. `initialValue`: Sections open until some are stored; none by default. `data-attr`:
 * Attribute the open sections persist under; without it, they stay local. `onValueChange`: Called after each change is
 * stored. `children`: The `Item`s.
 */
function Root<T extends string>({
  initialValue = [],
  'data-key': key,
  'data-attr': attr,
  onValueChange,
  children,
  ...rootProps
}: AccordionWidgetRootProps<T>) {
  const { values, provide } = useWidgetValues({ root: 'AccordionWidget.Root', part: 'AccordionWidget.Item' })

  return (
    <Persist.Root<string[]>
      data-key={key}
      data-attr={attr}
      initialValue={initialValue}
    >
      {({ value, setValue }) => (
        <Accordion.Root
          {...rootProps}
          value={widgetValuesOffered(values, value)}
          // typed here, since the styled root types its values loosely
          onValueChange={(next: T[], details: Parameters<NonNullable<Accordion.Root.Props['onValueChange']>>[1]) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {provide(children)}
        </Accordion.Root>
      )}
    </Persist.Root>
  )
}

/**
 * One section: Base UI's item, which also tells the root it is offered.
 *
 * @param props - The item's props, Base UI's own.
 */
function Item(props: Accordion.Item.Props) {
  // Base UI types the value loosely; persisted widgets offer strings
  useWidgetValueOffered(typeof props.value === 'string' ? props.value : undefined)
  return <Accordion.Item {...props} />
}

/**
 * An accordion as compound parts, the open sections kept through `@practic/persist`: `Root` stores them and `Item`
 * offers a value; the other parts are the styled `Accordion` ones (`Accordion.Header`, `.Trigger`, `.Panel`).
 *
 * @example
 * <AccordionWidget.Root data-key='practic_app_sections' data-attr='value'>
 *   <AccordionWidget.Item value='shipping'>
 *     <Accordion.Header>
 *       <Accordion.Trigger>Shipping</Accordion.Trigger>
 *     </Accordion.Header>
 *     <Accordion.Panel>…</Accordion.Panel>
 *   </AccordionWidget.Item>
 * </AccordionWidget.Root>
 */
export const AccordionWidget = { Root, Item }

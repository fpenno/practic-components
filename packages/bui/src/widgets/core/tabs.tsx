import { Tabs } from '@/components/base-ui/styled'
import { Persist } from '@/components/persist'
import { type PersistedWidgetProps } from './widget-props'
import { useWidgetValueOffered, useWidgetValues, widgetValueOffered } from './widget-values'

export type TabsWidgetRootProps<T extends string> = PersistedWidgetProps<Tabs.Root.Props, T, 'value' | 'defaultValue'> &
  Pick<Tabs.Root.Props, 'children'>

/**
 * Tabs whose selected tab can persist: Base UI's root, its value kept through `@practic/persist`. A stored tab that is
 * gone falls back to the first tab offered. The root's own props, such as `orientation`, pass through.
 *
 * @param props - Root props. `initialValue`: Tab selected until one is stored; the first offered by default. The tabs
 * offer themselves once they mount, so a page rendered on the server names its first tab here to send it already
 * selected. `data-attr`: Attribute the selected tab persists under; without it, it stays local. `onValueChange`: Called
 * after each change is stored. `children`: The parts: `List` with its `Tab`s, and a `Panel` for each.
 */
function Root<T extends string>({ initialValue, 'data-key': key, 'data-attr': attr, onValueChange, children, ...rootProps }: TabsWidgetRootProps<T>) {
  const { values, provide } = useWidgetValues({ root: 'TabsWidget.Root', part: 'TabsWidget.Tab' })
  const first = values?.[0] ?? null

  return (
    <Persist.Root<string | null>
      data-key={key}
      data-attr={attr}
      initialValue={initialValue ?? null}
    >
      {({ value, setValue }) => (
        <Tabs.Root
          {...rootProps}
          // the stored tab, or the first one offered when none is stored or it is gone
          value={widgetValueOffered(values, value) ?? first}
          // typed here, since the styled root types its value loosely
          onValueChange={(next: T, details: Parameters<NonNullable<Tabs.Root.Props['onValueChange']>>[1]) => {
            setValue(next)
            onValueChange?.(next, details)
          }}
        >
          {provide(children)}
        </Tabs.Root>
      )}
    </Persist.Root>
  )
}

/**
 * One tab: Base UI's, which also tells the root it is offered.
 *
 * @param props - The tab's props, Base UI's own.
 */
function Tab(props: Tabs.Tab.Props) {
  // Base UI types the value loosely; persisted widgets offer strings
  useWidgetValueOffered(typeof props.value === 'string' ? props.value : undefined)
  return <Tabs.Tab {...props} />
}

/**
 * Tabs as compound parts, the selected tab kept through `@practic/persist`: `Root` stores it and `Tab` offers a value;
 * the other parts are the styled `Tabs` ones (`Tabs.List`, `Tabs.Indicator`, `Tabs.Panel`).
 *
 * @example
 * <TabsWidget.Root data-key='practic_app_tab' data-attr='value'>
 *   <Tabs.List>
 *     <TabsWidget.Tab value='settings'>Settings</TabsWidget.Tab>
 *     <TabsWidget.Tab value='accounts'>Accounts</TabsWidget.Tab>
 *   </Tabs.List>
 *   <Tabs.Panel value='settings'>…</Tabs.Panel>
 *   <Tabs.Panel value='accounts'>…</Tabs.Panel>
 * </TabsWidget.Root>
 */
export const TabsWidget = { Root, Tab }

import { Accordion, Autocomplete, Checkbox, Combobox, Radio, Select, Tabs } from '@/components/base-ui/styled'
import { AccordionWidget } from '@/widgets/core/accordion'
import { AutocompleteWidget } from '@/widgets/core/autocomplete'
import { CheckboxGroupWidget } from '@/widgets/core/checkbox-group'
import { ComboboxWidget } from '@/widgets/core/combobox'
import { RadioGroupWidget } from '@/widgets/core/radio-group'
import { SelectWidget } from '@/widgets/core/select'
import { TabsWidget } from '@/widgets/core/tabs'
import { ToggleGroupWidget } from '@/widgets/core/toggle-group'
import { fruits, storeKey } from './demo-data'

/** Show an accordion whose open sections persist, its sections composed as parts. */
export function AccordionExample() {
  return (
    <AccordionWidget.Root
      data-key={storeKey}
      data-attr='accordion'
      initialValue={['first']}
    >
      <AccordionWidget.Item value='first'>
        <Accordion.Header>
          <Accordion.Trigger>First section</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>First panel content.</Accordion.Panel>
      </AccordionWidget.Item>
      <AccordionWidget.Item value='second'>
        <Accordion.Header>
          <Accordion.Trigger>Second section</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Panel>Second panel content.</Accordion.Panel>
      </AccordionWidget.Item>
    </AccordionWidget.Root>
  )
}

/** Show an input suggesting fruits as you type, its text persisted. */
export function AutocompleteExample() {
  return (
    <AutocompleteWidget.Root
      data-key={storeKey}
      data-attr='autocomplete'
      items={fruits}
    >
      <Autocomplete.Input
        aria-label='Fruit'
        placeholder='Search fruits'
      />
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={4}>
          <Autocomplete.Popup>
            <Autocomplete.Empty>No fruits found.</Autocomplete.Empty>
            <Autocomplete.List>
              {(fruit: string) => (
                <Autocomplete.Item
                  key={fruit}
                  value={fruit}
                >
                  {fruit}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </AutocompleteWidget.Root>
  )
}

/** Show a group of checkboxes whose checked fruits persist, each labelled. */
export function CheckboxGroupExample() {
  return (
    <CheckboxGroupWidget.Root
      data-key={storeKey}
      data-attr='checkbox-group'
      aria-label='Fruits'
      initialValue={['Apple']}
    >
      {fruits.slice(0, 3).map((fruit) => (
        <label key={fruit}>
          <CheckboxGroupWidget.Checkbox value={fruit}>
            <Checkbox.Indicator />
          </CheckboxGroupWidget.Checkbox>
          {fruit}
        </label>
      ))}
    </CheckboxGroupWidget.Root>
  )
}

/** Show a filterable list of fruits whose choice persists. */
export function ComboboxExample() {
  return (
    <ComboboxWidget.Root
      data-key={storeKey}
      data-attr='combobox'
      items={fruits}
    >
      <Combobox.Input
        aria-label='Fruit'
        placeholder='Choose a fruit'
      />
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4}>
          <Combobox.Popup>
            <Combobox.Empty>No fruits found.</Combobox.Empty>
            <Combobox.List>
              {(fruit: string) => (
                <Combobox.Item
                  key={fruit}
                  value={fruit}
                >
                  <Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
                  {fruit}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </ComboboxWidget.Root>
  )
}

/** Show a radio group whose chosen size persists, each radio labelled. */
export function RadioGroupExample() {
  return (
    <RadioGroupWidget.Root
      data-key={storeKey}
      data-attr='radio-group'
      aria-label='Size'
      initialValue='Medium'
    >
      {['Small', 'Medium', 'Large'].map((size) => (
        <label key={size}>
          <RadioGroupWidget.Radio value={size}>
            <Radio.Indicator />
          </RadioGroupWidget.Radio>
          {size}
        </label>
      ))}
    </RadioGroupWidget.Root>
  )
}

/** Show a select of fruits whose choice persists. */
export function SelectExample() {
  const options = fruits.slice(0, 3)
  return (
    <SelectWidget.Root
      data-key={storeKey}
      data-attr='select'
      items={options}
    >
      <Select.Trigger aria-label='Fruit'>
        <Select.Value placeholder='Choose a fruit' />
        <Select.Icon>▾</Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              {options.map((fruit) => (
                <Select.Item
                  key={fruit}
                  value={fruit}
                >
                  <Select.ItemIndicator>✓</Select.ItemIndicator>
                  <Select.ItemText>{fruit}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </SelectWidget.Root>
  )
}

/** Show tabs whose chosen tab persists, the first chosen until then. */
export function TabsExample() {
  const tabs = ['Overview', 'Projects', 'Account']
  return (
    <TabsWidget.Root
      data-key={storeKey}
      data-attr='tabs'
    >
      <Tabs.List>
        {tabs.map((tab) => (
          <TabsWidget.Tab
            key={tab}
            value={tab}
          >
            {tab}
          </TabsWidget.Tab>
        ))}
      </Tabs.List>
      {tabs.map((tab) => (
        <Tabs.Panel
          key={tab}
          value={tab}
        >
          {tab} panel content.
        </Tabs.Panel>
      ))}
    </TabsWidget.Root>
  )
}

/** Show a toggle group whose pressed alignment persists. */
export function ToggleGroupExample() {
  return (
    <ToggleGroupWidget.Root
      data-key={storeKey}
      data-attr='toggle-group'
      aria-label='Text alignment'
      initialValue={['Left']}
    >
      {['Left', 'Center', 'Right'].map((alignment) => (
        <ToggleGroupWidget.Toggle
          key={alignment}
          value={alignment}
        >
          {alignment}
        </ToggleGroupWidget.Toggle>
      ))}
    </ToggleGroupWidget.Root>
  )
}

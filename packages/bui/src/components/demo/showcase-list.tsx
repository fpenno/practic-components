import logo from '@/assets/practic-logo-light-96.png'
import { Button, Separator } from '@/components/base-ui/styled'
import { ButtonIconExample, ChoiceControlsExample, FileControlsExample, LoadingStatusExample } from '@/components/demo/examples/controls'
import { CssValueEditorExample, CssValuePanelExample, TailwindClassFieldExample } from '@/components/demo/examples/css'
import {
  PanelFloatingExample,
  HelpDialogExample,
  HelpDialogTextExample,
  MarkdownContentExample,
  PanelSettingsExample,
} from '@/components/demo/examples/panels'
import { SavedToastButton } from '@/components/demo/examples/toast'
import {
  AccordionExample,
  AutocompleteExample,
  CheckboxGroupExample,
  ComboboxExample,
  RadioGroupExample,
  SelectExample,
  TabsExample,
  ToggleGroupExample,
} from '@/components/demo/examples/choices'
import {
  AlertDialogComposedExample,
  AvatarComposedExample,
  ContextMenuComposedExample,
  DialogComposedExample,
  DrawerComposedExample,
  FieldsetComposedExample,
  FormComposedExample,
  MenuComposedExample,
  MenubarComposedExample,
  MeterComposedExample,
  NavigationMenuComposedExample,
  PopoverComposedExample,
  PreviewCardComposedExample,
  ProgressComposedExample,
  ScrollAreaComposedExample,
  ToastComposedExample,
  ToolbarComposedExample,
  TooltipComposedExample,
} from '@/components/demo/examples/composed'
import { storeKey } from '@/components/demo/examples/demo-data'
import { FieldComposedExample } from '@/components/demo/examples/fields'
import { themeCssGetLeadingClass } from '@/lib/theme-css'
import { AlertDialogWidget } from '@/widgets/core/alert-dialog'
import { AvatarWidget } from '@/widgets/core/avatar'
import { CheckboxWidget } from '@/widgets/core/checkbox'
import { CollapsibleWidget } from '@/widgets/core/collapsible'
import { ContextMenuWidget } from '@/widgets/core/context-menu'
import { DialogWidget } from '@/widgets/core/dialog'
import { DrawerWidget } from '@/widgets/core/drawer'
import { FieldWidget } from '@/widgets/core/field'
import { FieldsetWidget } from '@/widgets/core/fieldset'
import { FormWidget } from '@/widgets/core/form'
import { InputWidget } from '@/widgets/core/input'
import { MenuWidget } from '@/widgets/core/menu'
import { MenubarWidget } from '@/widgets/core/menubar'
import { MeterWidget } from '@/widgets/core/meter'
import { NavigationMenuWidget } from '@/widgets/core/navigation-menu'
import { NumberFieldWidget } from '@/widgets/core/number-field'
import { OTPFieldWidget } from '@/widgets/core/otp-field'
import { PopoverWidget } from '@/widgets/core/popover'
import { PreviewCardWidget } from '@/widgets/core/preview-card'
import { ProgressWidget } from '@/widgets/core/progress'
import { ScrollAreaWidget } from '@/widgets/core/scroll-area'
import { SliderWidget } from '@/widgets/core/slider'
import { SwitchWidget } from '@/widgets/core/switch'
import { ToastWidget } from '@/widgets/core/toast'
import { ToggleWidget } from '@/widgets/core/toggle'
import { ToolbarWidget } from '@/widgets/core/toolbar'
import { TooltipWidget } from '@/widgets/core/tooltip'
import type { ReactNode } from 'react'

export type ShowcaseEntry = {
  /** Styled component file name, such as `checkbox-group`, or the widget's own name for widgets built from several. */
  id: string
  title: string
  /** Part-class prefixes of the components the showcase shows, such as `CheckboxGroup` for `.CheckboxGroup`. */
  parts: string[]
  element: ReactNode
}

/**
 * Every widget shown by the demo, core widgets in styled file order followed by those built from several components,
 * persisting under `bui-demo` when it holds state.
 */
export const showcaseList: ShowcaseEntry[] = [
  {
    id: 'accordion',
    title: 'Accordion',
    parts: ['Accordion'],
    element: <AccordionExample />,
  },
  {
    id: 'alert-dialog',
    title: 'Alert Dialog',
    parts: ['AlertDialog'],
    element: (
      <>
        <AlertDialogWidget
          trigger='Delete item'
          title='Delete item?'
          description='This action cannot be undone.'
          variant='danger'
          labels={{ confirm: 'Delete' }}
        />
        <AlertDialogComposedExample />
      </>
    ),
  },
  {
    id: 'autocomplete',
    title: 'Autocomplete',
    parts: ['Autocomplete'],
    element: <AutocompleteExample />,
  },
  {
    id: 'avatar',
    title: 'Avatar',
    parts: ['Avatar'],
    element: (
      <>
        <AvatarWidget
          src={logo}
          alt='Logo'
          fallback='CM'
        />
        <AvatarComposedExample />
      </>
    ),
  },
  {
    id: 'button',
    title: 'Button',
    parts: ['Button'],
    element: (
      <>
        <Button>Button</Button>
        <Button data-variant='primary'>Primary</Button>
        <Button data-variant='danger'>Danger</Button>
        <Button disabled>Disabled</Button>
      </>
    ),
  },
  {
    id: 'checkbox',
    title: 'Checkbox',
    parts: ['Checkbox'],
    element: (
      <CheckboxWidget
        data-key={storeKey}
        data-attr='checkbox'
      >
        Accept terms
      </CheckboxWidget>
    ),
  },
  {
    id: 'checkbox-group',
    title: 'Checkbox Group',
    parts: ['CheckboxGroup'],
    element: <CheckboxGroupExample />,
  },
  {
    id: 'collapsible',
    title: 'Collapsible',
    parts: ['Collapsible'],
    element: (
      <CollapsibleWidget
        data-key={storeKey}
        data-attr='collapsible'
        trigger='Details'
      >
        Collapsible panel content.
      </CollapsibleWidget>
    ),
  },
  {
    id: 'combobox',
    title: 'Combobox',
    parts: ['Combobox'],
    element: <ComboboxExample />,
  },
  {
    id: 'context-menu',
    title: 'Context Menu',
    parts: ['ContextMenu'],
    element: (
      <>
        <ContextMenuWidget
          trigger='Right-click here'
          items={[{ label: 'Copy' }, { label: 'Paste' }]}
        />
        <ContextMenuComposedExample />
      </>
    ),
  },
  {
    id: 'dialog',
    title: 'Dialog',
    parts: ['Dialog'],
    element: (
      <>
        <DialogWidget
          trigger='Open dialog'
          title='Notifications'
          description='You are all caught up.'
          overrides={{ propsTrigger: { title: 'Shows your notifications' }, propsPopup: { style: { maxWidth: '22rem' } } }}
        />
        <DialogComposedExample />
      </>
    ),
  },
  {
    id: 'drawer',
    title: 'Drawer',
    parts: ['Drawer'],
    element: (
      <>
        <DrawerWidget
          trigger='Open drawer'
          title='Drawer'
          description='Swipe down or press close to dismiss.'
        />
        <DrawerComposedExample />
      </>
    ),
  },
  {
    id: 'field',
    title: 'Field',
    parts: ['Field'],
    element: (
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '1.5rem' }}>
        <FieldWidget
          data-key={storeKey}
          data-attr='field'
          label='Name'
          description='Visible on your profile'
          overrides={{ propsControl: { placeholder: 'Your name' } }}
        />
        <FieldComposedExample />
      </div>
    ),
  },
  {
    id: 'fieldset',
    title: 'Fieldset',
    parts: ['Fieldset'],
    element: (
      <>
        <FieldsetWidget
          legend='Billing details'
          fields={[
            { name: 'company', label: 'Company' },
            { name: 'tax-id', label: 'Tax ID' },
          ]}
        />
        <FieldsetComposedExample />
      </>
    ),
  },
  {
    id: 'form',
    title: 'Form',
    parts: ['Form'],
    element: (
      <>
        <FormWidget fields={[{ name: 'email', label: 'Email', overrides: { propsControl: { type: 'email', required: true } } }]} />
        <FormComposedExample />
      </>
    ),
  },
  {
    id: 'input',
    title: 'Input',
    parts: ['Input'],
    element: (
      <InputWidget
        data-key={storeKey}
        data-attr='input'
        aria-label='Search'
        placeholder='Search'
      />
    ),
  },
  {
    id: 'menu',
    title: 'Menu',
    parts: ['Menu'],
    element: (
      <>
        <MenuWidget
          trigger='Actions'
          items={[{ label: 'Rename' }, { label: 'Duplicate' }, 'separator', { label: 'Delete', disabled: true }]}
        />
        <MenuComposedExample />
      </>
    ),
  },
  {
    id: 'menubar',
    title: 'Menubar',
    parts: ['Menubar'],
    element: (
      <>
        <MenubarWidget
          menus={[
            { label: 'File', items: [{ label: 'New' }, { label: 'Open' }, { label: 'Save' }] },
            { label: 'Edit', items: [{ label: 'Undo' }, { label: 'Redo' }] },
          ]}
        />
        <MenubarComposedExample />
      </>
    ),
  },
  {
    id: 'meter',
    title: 'Meter',
    parts: ['Meter'],
    element: (
      <>
        <MeterWidget
          label='Storage'
          value={60}
        />
        <MeterComposedExample />
      </>
    ),
  },
  {
    id: 'navigation-menu',
    title: 'Navigation Menu',
    parts: ['NavigationMenu'],
    element: (
      <>
        <NavigationMenuWidget
          items={[
            {
              label: 'Guides',
              links: [
                { label: 'Quick start', href: '#navigation-menu' },
                { label: 'Accessibility', href: '#navigation-menu' },
              ],
            },
            { label: 'Releases', href: '#navigation-menu' },
          ]}
        />
        <NavigationMenuComposedExample />
      </>
    ),
  },
  {
    id: 'number-field',
    title: 'Number Field',
    parts: ['NumberField'],
    element: (
      <NumberFieldWidget
        data-key={storeKey}
        data-attr='number-field'
        label='Quantity'
        initialValue={1}
      />
    ),
  },
  {
    id: 'otp-field',
    title: 'OTP Field',
    parts: ['OTPField'],
    element: (
      <OTPFieldWidget
        data-key={storeKey}
        data-attr='otp-field'
      />
    ),
  },
  {
    id: 'popover',
    title: 'Popover',
    parts: ['Popover'],
    element: (
      <>
        <PopoverWidget
          trigger='Open popover'
          title='Popover'
          description='Anchored to its trigger.'
        />
        <PopoverComposedExample />
      </>
    ),
  },
  {
    id: 'preview-card',
    title: 'Preview Card',
    parts: ['PreviewCard'],
    element: (
      <>
        <PreviewCardWidget
          href='#preview-card'
          trigger='Hover this link'
        >
          A preview of the linked content.
        </PreviewCardWidget>
        <PreviewCardComposedExample />
      </>
    ),
  },
  {
    id: 'progress',
    title: 'Progress',
    parts: ['Progress'],
    element: (
      <>
        <ProgressWidget
          label='Uploading'
          value={40}
        />
        <ProgressComposedExample />
      </>
    ),
  },
  {
    id: 'radio-group',
    title: 'Radio Group',
    parts: ['Radio', 'RadioGroup'],
    element: <RadioGroupExample />,
  },
  {
    id: 'scroll-area',
    title: 'Scroll Area',
    parts: ['ScrollArea'],
    element: (
      <>
        <ScrollAreaWidget resizable>
          {Array.from({ length: 6 }, (_, index) => (
            <p key={index}>Paragraph {index + 1} of scrollable content inside a fixed-height area.</p>
          ))}
        </ScrollAreaWidget>
        <ScrollAreaComposedExample />
      </>
    ),
  },
  {
    id: 'select',
    title: 'Select',
    parts: ['Select'],
    element: <SelectExample />,
  },
  {
    id: 'separator',
    title: 'Separator',
    parts: ['Separator'],
    element: (
      <div>
        <p>Above</p>
        <Separator />
        <p>Below</p>
      </div>
    ),
  },
  {
    id: 'slider',
    title: 'Slider',
    parts: ['Slider'],
    element: (
      <SliderWidget
        data-key={storeKey}
        data-attr='slider'
        label='Volume'
        initialValue={50}
      />
    ),
  },
  {
    id: 'switch',
    title: 'Switch',
    parts: ['Switch'],
    element: (
      <SwitchWidget
        data-key={storeKey}
        data-attr='switch'
      >
        Notifications
      </SwitchWidget>
    ),
  },
  {
    id: 'tabs',
    title: 'Tabs',
    parts: ['Tabs'],
    element: <TabsExample />,
  },
  {
    id: 'toast',
    title: 'Toast',
    parts: ['Toast'],
    element: (
      <>
        <ToastWidget>
          <SavedToastButton />
        </ToastWidget>
        <ToastComposedExample />
      </>
    ),
  },
  {
    id: 'toggle',
    title: 'Toggle',
    parts: ['Toggle'],
    element: (
      <ToggleWidget
        data-key={storeKey}
        data-attr='toggle'
      >
        Bold
      </ToggleWidget>
    ),
  },
  {
    id: 'toggle-group',
    title: 'Toggle Group',
    parts: ['ToggleGroup'],
    element: <ToggleGroupExample />,
  },
  {
    id: 'toolbar',
    title: 'Toolbar',
    parts: ['Toolbar'],
    element: (
      <>
        <ToolbarWidget
          // its four controls are wider than a phone's row, so they wrap instead of scrolling the page sideways
          className='flex-wrap'
          items={[
            { group: { 'aria-label': 'Formatting' }, items: [{ button: { children: 'Bold' } }, { button: { children: 'Italic' } }] },
            'separator',
            { link: { href: '#toolbar', children: 'Help' } },
            { input: { 'aria-label': 'Search', placeholder: 'Search' } },
          ]}
        />
        <ToolbarComposedExample />
      </>
    ),
  },
  {
    id: 'tooltip',
    title: 'Tooltip',
    parts: ['Tooltip'],
    element: (
      <>
        <TooltipWidget trigger='Hover me'>Tooltip content</TooltipWidget>
        <TooltipComposedExample />
      </>
    ),
  },
  {
    id: 'floating-panel',
    title: 'Floating Panel',
    parts: ['Popover', 'Toggle', 'Input'],
    element: (
      <PanelFloatingExample
        data-key={storeKey}
        data-attr='floating-panel'
      />
    ),
  },
  {
    id: 'settings-panel',
    title: 'Settings Panel',
    parts: ['Popover', 'Toggle', 'Select', 'NumberField', 'Input', 'Button'],
    element: (
      <PanelSettingsExample
        data-key={storeKey}
        data-attr='settings-panel'
      />
    ),
  },
  {
    id: 'help-dialog',
    title: 'Help Dialog',
    parts: ['Dialog'],
    element: (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <HelpDialogExample />
        <HelpDialogTextExample />
      </div>
    ),
  },
  {
    id: 'markdown-content',
    title: 'Markdown Content',
    parts: [],
    element: (
      // one block, so the showcase's row of examples does not set the Markdown's heading beside its text
      <div style={{ maxWidth: 'min(40rem, 100%)' }}>
        <MarkdownContentExample />
      </div>
    ),
  },
  {
    id: 'choice-controls',
    title: 'Value Select and Suggest Input',
    parts: ['Select', 'Autocomplete'],
    element: (
      <ChoiceControlsExample
        data-key={storeKey}
        data-attr='choice-controls'
      />
    ),
  },
  {
    id: 'file-controls',
    title: 'File Controls',
    parts: ['Button'],
    element: (
      <FileControlsExample
        data-key={storeKey}
        data-attr='file-controls'
      />
    ),
  },
  { id: 'button-icon', title: 'Button Icon', parts: ['Button'], element: <ButtonIconExample /> },
  { id: 'loading-status', title: 'Loading Status', parts: [], element: <LoadingStatusExample /> },
  {
    id: 'css-value-editor',
    title: 'CSS Value Editor',
    parts: ['Select', 'Slider', 'NumberField', 'Input', 'Toggle', 'Button', 'Fieldset', 'Checkbox', 'Collapsible', 'Autocomplete'],
    element: (
      <CssValueEditorExample
        data-key={storeKey}
        data-attr='css-value-editor'
      />
    ),
  },
  {
    id: 'css-value-panel',
    title: 'CSS Value Panel',
    parts: ['Popover', 'Toggle', 'Button'],
    element: (
      <CssValuePanelExample
        data-key={storeKey}
        data-attr='css-value-panel'
      />
    ),
  },
  {
    id: 'tailwind-class-field',
    title: 'Tailwind Class Field',
    parts: ['Input', 'Button'],
    element: (
      <TailwindClassFieldExample
        data-key={storeKey}
        data-attr='tailwind-class-field'
      />
    ),
  },
]

/**
 * Decides whether a theme selector styles a widget's components. A selector belongs to the longest matching prefix,
 * so `.CheckboxGroup` belongs to Checkbox Group rather than Checkbox; `:root` token blocks belong to every widget.
 *
 * @param widget - Widget whose selectors are wanted.
 * @param selector - Theme selector.
 * @param widgets - Every widget a selector could belong to, which decides the longest prefix; the showcase's own by
 * default, or a list of the caller's own components.
 */
export function showcaseIsWidgetSelector(
  widget: Pick<ShowcaseEntry, 'parts'>,
  selector: string,
  widgets: Pick<ShowcaseEntry, 'parts'>[] = showcaseList,
) {
  if (selector.startsWith(':root')) return true

  const part = themeCssGetLeadingClass(selector)?.slice(1)
  if (!part) return false

  const owner = widgets
    .flatMap((item) => item.parts)
    .filter((prefix) => part.startsWith(prefix))
    .sort((a, b) => b.length - a.length)[0]
  return owner !== undefined && widget.parts.includes(owner)
}

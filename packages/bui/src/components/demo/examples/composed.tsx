import logo from '@/assets/practic-logo-light-96.png'
import {
  AlertDialog,
  Avatar,
  Button,
  ContextMenu,
  Dialog,
  Drawer,
  Field,
  Fieldset,
  Form,
  Input,
  Menu,
  Menubar,
  Meter,
  NavigationMenu,
  Popover,
  PreviewCard,
  Progress,
  ScrollArea,
  Toast,
  Toggle,
  ToggleGroup,
  Toolbar,
  Tooltip,
} from '@/components/base-ui/styled'
import { FieldWidget } from '@/widgets/core/field'
import { ToastWidget } from '@/widgets/core/toast'
import { storeKey } from './demo-data'

// Each example composes the styled parts a preset places, in an arrangement the preset doesn't offer, so the showcase
// shows both ways side by side.

/** Show an alert dialog composed from its parts: a third choice between backing out and the dangerous action. */
export function AlertDialogComposedExample() {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger data-variant='danger'>Leave project</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop />
        <AlertDialog.Popup>
          <AlertDialog.Title>Leave project?</AlertDialog.Title>
          <AlertDialog.Description>You lose access until someone invites you again.</AlertDialog.Description>
          <AlertDialog.Close>Stay</AlertDialog.Close>
          <AlertDialog.Close>Mute instead</AlertDialog.Close>
          <AlertDialog.Close data-variant='danger'>Leave</AlertDialog.Close>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

/** A button that shows a toast offering to undo, inside the toast provider of {@link ToastComposedExample}. */
function UndoToastButton() {
  const toastManager = Toast.useToastManager()
  return <Button onClick={() => toastManager.add({ title: 'Draft deleted', actionProps: { children: 'Undo' } })}>Delete draft</Button>
}

/** Show toasts composed from their parts through `ToastWidget.List`: each with an action, which the preset's lack. */
export function ToastComposedExample() {
  return (
    <Toast.Provider>
      <UndoToastButton />
      <Toast.Portal>
        <Toast.Viewport>
          <ToastWidget.List>
            {() => (
              <>
                <Toast.Title />
                <Toast.Action />
                <Toast.Close>Dismiss</Toast.Close>
              </>
            )}
          </ToastWidget.List>
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  )
}

/** Show a dialog composed from its parts: a field in the body, and two actions in a row instead of one close button. */
export function DialogComposedExample() {
  return (
    <Dialog.Root>
      <Dialog.Trigger>Rename project</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup>
          <Dialog.Title>Rename project</Dialog.Title>
          <Dialog.Description>The new name shows everywhere the project is listed.</Dialog.Description>
          <Field.Root>
            <Field.Label>Project name</Field.Label>
            <Field.Control defaultValue='Practic' />
          </Field.Root>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Dialog.Close>Cancel</Dialog.Close>
            <Dialog.Close data-variant='primary'>Rename</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Show a drawer composed from its parts: its close button above the title, and a list as its content. */
export function DrawerComposedExample() {
  return (
    <Drawer.Root>
      <Drawer.Trigger>Open recent files</Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.Viewport>
          <Drawer.Popup>
            <Drawer.Close style={{ alignSelf: 'flex-end' }}>Done</Drawer.Close>
            <Drawer.Title>Recent files</Drawer.Title>
            <ul>
              <li>Roadmap.md</li>
              <li>Budget.xlsx</li>
              <li>Logo.svg</li>
            </ul>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}

/** Show a popover composed from its parts: an arrow, an input to copy from, and a close button. */
export function PopoverComposedExample() {
  return (
    <Popover.Root>
      <Popover.Trigger>Share</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8}>
          <Popover.Popup>
            <Popover.Arrow />
            <Popover.Title>Share link</Popover.Title>
            <Input
              aria-label='Link'
              readOnly
              defaultValue='https://practic.dev/p/42'
            />
            <Popover.Close>Done</Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

/** Show a preview card composed from its parts: an arrow, and an image beside the text. */
export function PreviewCardComposedExample() {
  return (
    <PreviewCard.Root>
      <PreviewCard.Trigger href='#preview-card'>Practic</PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner sideOffset={8}>
          <PreviewCard.Popup style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <PreviewCard.Arrow />
            <img
              src={logo}
              alt=''
              width={48}
              height={48}
            />
            Components built on Base UI, themed and ready to compose.
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  )
}

/** Show a tooltip composed from its parts: carried by an existing button, below it, with an arrow. */
export function TooltipComposedExample() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<Button data-variant='primary' />}>Publish</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner
          side='bottom'
          sideOffset={8}
        >
          <Tooltip.Popup>
            <Tooltip.Arrow />
            Makes the page public
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** Show a menu composed from its parts: a labelled group of radio items and a checkbox item, which entries can't be. */
export function MenuComposedExample() {
  return (
    <Menu.Root>
      <Menu.Trigger>View</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={4}>
          <Menu.Popup>
            <Menu.Group>
              <Menu.GroupLabel>Sort by</Menu.GroupLabel>
              <Menu.RadioGroup defaultValue='name'>
                <Menu.RadioItem value='name'>
                  <Menu.RadioItemIndicator>•</Menu.RadioItemIndicator>
                  Name
                </Menu.RadioItem>
                <Menu.RadioItem value='date'>
                  <Menu.RadioItemIndicator>•</Menu.RadioItemIndicator>
                  Date
                </Menu.RadioItem>
              </Menu.RadioGroup>
            </Menu.Group>
            <Menu.Separator />
            <Menu.CheckboxItem defaultChecked>
              <Menu.CheckboxItemIndicator>✓</Menu.CheckboxItemIndicator>
              Show hidden files
            </Menu.CheckboxItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

/** Show a context menu composed from its parts: a labelled group and a link item. */
export function ContextMenuComposedExample() {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger>Right-click for links</ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner>
          <ContextMenu.Popup>
            <ContextMenu.Group>
              <ContextMenu.GroupLabel>Open</ContextMenu.GroupLabel>
              <ContextMenu.LinkItem href='#context-menu'>In this tab</ContextMenu.LinkItem>
            </ContextMenu.Group>
            <ContextMenu.Separator />
            <ContextMenu.Item>Copy link</ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  )
}

/** Show a menubar composed from its parts: a menu holding a submenu. */
export function MenubarComposedExample() {
  return (
    <Menubar>
      <Menu.Root>
        <Menu.Trigger>Project</Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner sideOffset={4}>
            <Menu.Popup>
              <Menu.Item>New project</Menu.Item>
              <Menu.SubmenuRoot>
                <Menu.SubmenuTrigger>Open recent</Menu.SubmenuTrigger>
                <Menu.Portal>
                  <Menu.Positioner>
                    <Menu.Popup>
                      <Menu.Item>Practic</Menu.Item>
                      <Menu.Item>Components</Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.SubmenuRoot>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </Menubar>
  )
}

/** Show a navigation menu composed from its parts: an icon on the trigger, and a description under each link. */
export function NavigationMenuComposedExample() {
  return (
    <NavigationMenu.Root>
      <NavigationMenu.List>
        <NavigationMenu.Item>
          <NavigationMenu.Trigger>
            Learn <NavigationMenu.Icon>▾</NavigationMenu.Icon>
          </NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <NavigationMenu.Link href='#navigation-menu'>
              <strong>Composition</strong>
              <p>Arrange the parts in any order.</p>
            </NavigationMenu.Link>
            <NavigationMenu.Link href='#navigation-menu'>
              <strong>Themes</strong>
              <p>Restyle every part at once.</p>
            </NavigationMenu.Link>
          </NavigationMenu.Content>
        </NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner sideOffset={4}>
          <NavigationMenu.Popup>
            <NavigationMenu.Viewport />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  )
}

/** Show a toolbar composed from its parts: a toggle group whose toggles are toolbar buttons, which items can't be. */
export function ToolbarComposedExample() {
  return (
    <Toolbar.Root aria-label='Alignment'>
      <ToggleGroup defaultValue={['left']}>
        <Toolbar.Button render={<Toggle value='left' />}>Left</Toolbar.Button>
        <Toolbar.Button render={<Toggle value='center' />}>Center</Toolbar.Button>
        <Toolbar.Button render={<Toggle value='right' />}>Right</Toolbar.Button>
      </ToggleGroup>
    </Toolbar.Root>
  )
}

/** Show a meter composed from its parts: its formatted value beside the label. */
export function MeterComposedExample() {
  return (
    <Meter.Root value={82}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
        <Meter.Label>Battery</Meter.Label>
        <Meter.Value />
      </div>
      <Meter.Track>
        <Meter.Indicator />
      </Meter.Track>
    </Meter.Root>
  )
}

/** Show a progress bar composed from its parts: its formatted value beside the label. */
export function ProgressComposedExample() {
  return (
    <Progress.Root value={70}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
        <Progress.Label>Exporting</Progress.Label>
        <Progress.Value />
      </div>
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
    </Progress.Root>
  )
}

/** Show an avatar composed from its parts: initials alone, without an image to wait for. */
export function AvatarComposedExample() {
  return (
    <Avatar.Root>
      <Avatar.Fallback>FP</Avatar.Fallback>
    </Avatar.Root>
  )
}

/** Show a scroll area composed from its parts: scrollbars on both axes, and the corner where they meet. */
export function ScrollAreaComposedExample() {
  return (
    <ScrollArea.Root style={{ width: '12rem', height: '6rem' }}>
      <ScrollArea.Viewport>
        <ScrollArea.Content style={{ width: '24rem' }}>
          {Array.from({ length: 4 }, (_, index) => (
            <p key={index}>Row {index + 1}: wide content that scrolls in both directions.</p>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation='vertical'>
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
      <ScrollArea.Scrollbar orientation='horizontal'>
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
      <ScrollArea.Corner />
    </ScrollArea.Root>
  )
}

/** Show a fieldset composed from its parts: its fields' text kept through `FieldWidget.Root`, which entries can't. */
export function FieldsetComposedExample() {
  return (
    <Fieldset.Root>
      <Fieldset.Legend>Shipping address</Fieldset.Legend>
      <FieldWidget.Root
        name='street'
        data-key={storeKey}
        data-attr='fieldset-street'
      >
        <Field.Label>Street</Field.Label>
        <FieldWidget.Control />
      </FieldWidget.Root>
      <FieldWidget.Root
        name='city'
        data-key={storeKey}
        data-attr='fieldset-city'
      >
        <Field.Label>City</Field.Label>
        <FieldWidget.Control />
      </FieldWidget.Root>
    </Fieldset.Root>
  )
}

/** Show a form composed from its parts: a worded error for a missing value, and a reset button beside submit. */
export function FormComposedExample() {
  return (
    <Form onFormSubmit={() => undefined}>
      <Field.Root name='username'>
        <Field.Label>Username</Field.Label>
        <Field.Control required />
        <Field.Error match='valueMissing'>Choose a username.</Field.Error>
      </Field.Root>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <Button
          type='submit'
          data-variant='primary'
        >
          Create account
        </Button>
        <Button type='reset'>Clear</Button>
      </div>
    </Form>
  )
}

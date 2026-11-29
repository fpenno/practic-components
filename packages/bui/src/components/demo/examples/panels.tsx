import { Button, Dialog, Input, Toggle } from '@/components/base-ui/styled'
import { Persist, type PersistKeys } from '@/components/persist'
import { SettingColor } from '@/widgets/controls/setting-color'
import { SettingNumber } from '@/widgets/controls/setting-number'
import { CtrlSelectOption, type CtrlSelectOptionItem } from '@/widgets/controls/select-option'
import { PanelFloating } from '@/widgets/panels/panel-floating'
import { HelpDialog } from '@/widgets/panels/help-dialog'
import { markdownCodeComponents } from '@/widgets/panels/markdown-code'
import { MarkdownContent } from '@/widgets/panels/markdown-content'
import { PanelSection, PanelSettings } from '@/widgets/panels/panel-settings'
import { useState } from 'react'

type Density = 'compact' | 'comfortable'

const densities: readonly CtrlSelectOptionItem<Density>[] = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
]

type ExampleSettings = { density: Density; columns: number; accent?: string }

const initialSettings: ExampleSettings = { density: 'comfortable', columns: 3, accent: '#3b82f6' }

/**
 * Shows a draggable floating panel opened from a button, or from another button that controls it, with a note field
 * inside, and a toggle that keeps it open when the pointer presses elsewhere.
 *
 * @param props - Optional persistence keys for the pin; without `data-attr` it lasts only while mounted.
 */
export function PanelFloatingExample(props: PersistKeys) {
  const [open, setOpen] = useState(false)
  const [keepOpen, setKeepOpen] = useState(false)

  return (
    <div style={{ display: 'flex', gap: '0.5rem' }}>
      <PanelFloating
        title='Notes'
        trigger={{ children: 'Open notes' }}
        pinKeys={props}
        draggable
        open={open}
        onOpenChange={setOpen}
        disablePointerDismissal={keepOpen}
      >
        <Input
          aria-label='Note'
          placeholder='Drag the title bar, or pin the panel'
        />
      </PanelFloating>
      <Button onClick={() => setOpen(true)}>Open from elsewhere</Button>
      <Toggle
        pressed={keepOpen}
        onPressedChange={setKeepOpen}
      >
        Keep open on outside clicks
      </Toggle>
    </div>
  )
}

/**
 * Shows a settings panel from a cog, with sections of labelled controls whose values can persist.
 *
 * @param props - Optional persistence keys; the pin is stored beside the settings under `<data-attr>:pinned`.
 */
export function PanelSettingsExample(props: PersistKeys) {
  return (
    <Persist.Root
      {...props}
      initialValue={initialSettings}
    >
      {({ value, setValue }) => (
        <PanelSettings
          label='Layout settings'
          pinKeys={{ 'data-key': props['data-key'], 'data-attr': props['data-attr'] && `${props['data-attr']}:pinned` }}
        >
          <PanelSection title='Grid'>
            <CtrlSelectOption
              label='Density'
              value={value.density}
              options={densities}
              onChange={(density) => setValue((current) => ({ ...current, density }))}
            />
            <SettingNumber
              label='Columns'
              value={value.columns}
              min={1}
              max={6}
              onChange={(columns) => setValue((current) => ({ ...current, columns }))}
            />
            <SettingColor
              label='Accent'
              value={value.accent ?? '#3b82f6'}
              onChange={(accent) => setValue((current) => ({ ...current, accent }))}
            />
          </PanelSection>
          <PanelSection title='Reset'>
            <Button onClick={() => setValue(initialSettings)}>Restore defaults</Button>
          </PanelSection>
        </PanelSettings>
      )}
    </Persist.Root>
  )
}

const layoutHelp = `## Layout

Pick a **Density** and the number of **Columns** in the layout settings, beside this button.

- Compact fits more cards on screen.
- Comfortable leaves room around them.

## Keyboard

| Key | Does |
| --- | --- |
| \`Escape\` | Closes this help |
| \`Tab\` | Moves between the settings |
`

/**
 * Show a help dialog from a "?" beside a settings cog, its instructions written in Markdown.
 */
export function HelpDialogExample() {
  return (
    <Dialog.Root>
      <HelpDialog.TriggerChrome aria-label='Layout help' />
      <HelpDialog.Popup
        title='Layout help'
        closeLabel='Close Layout help'
      >
        <MarkdownContent>{layoutHelp}</MarkdownContent>
      </HelpDialog.Popup>
    </Dialog.Root>
  )
}

const connectHelp = `## Connect

Sign in as **{user}** on {host}, then open the **Projects** page.

- Your user name is the address above, exactly as written.
`

/**
 * Show help from a button with a text of its own, with values filled into the Markdown, and the help's body tuned
 * through `overrides`.
 */
export function HelpDialogTextExample() {
  return (
    <Dialog.Root>
      <Dialog.Trigger>How to connect</Dialog.Trigger>
      <HelpDialog.Popup
        title='How to connect'
        closeLabel='Close How to connect'
        overrides={{ propsBody: { style: { paddingBlock: '0.5rem' } } }}
      >
        <MarkdownContent values={{ user: 'first_last@example.com', host: 'mail.example.com' }}>{connectHelp}</MarkdownContent>
      </HelpDialog.Popup>
    </Dialog.Root>
  )
}

const releaseNotes = `## Release notes

Version **2.0** adds \`columns\` to the grid, and [the guide](#markdown-content) shows each setting.

- Tables and task lists follow GitHub's Markdown.
- [x] Code blocks name their language, and are highlighted in either colour mode.

\`\`\`tsx
import { Grid } from './grid'

export function Gallery() {
  return <Grid columns={3} label='Photos' />
}
\`\`\`
`

/**
 * Show Markdown rendered with GitHub's extensions, its fenced code highlighted through `markdownCodeComponents`.
 */
export function MarkdownContentExample() {
  return <MarkdownContent components={markdownCodeComponents}>{releaseNotes}</MarkdownContent>
}

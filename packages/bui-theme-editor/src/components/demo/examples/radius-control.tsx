import { ThemeEditor, useThemeEditor } from '@practic/bui-theme-editor'
import { Button } from '@practic/bui'
import { IsolatedFrame } from '@practic/bui/app'
import { SettingNumber } from '@practic/bui/widgets'
import { useState } from 'react'
import '@practic/bui/themes/barebones.css'

// one control of your own: the theme's corner radius, written into its :root tokens
/**
 * A control of one's own that edits the theme's radius token through `useThemeEditor`.
 */
function RadiusSetting() {
  const { setProperty } = useThemeEditor()
  const [radius, setRadius] = useState(4)

  return (
    <SettingNumber
      label='Corner radius'
      value={radius}
      min={0}
      max={24}
      onChange={(next) => {
        setRadius(next)
        setProperty(':root', '--radius', `${next}px`)
      }}
    />
  )
}

/**
 * The README's hook example: the editor with a part of one's own beside its panel.
 */
export function RadiusControl() {
  return (
    <ThemeEditor.Root>
      <RadiusSetting />
      <IsolatedFrame
        title='Preview'
        style={{ width: 320, height: 120 }}
      >
        <ThemeEditor.Style />
        <Button>Rounded</Button>
      </IsolatedFrame>
      <ThemeEditor.Download />
    </ThemeEditor.Root>
  )
}

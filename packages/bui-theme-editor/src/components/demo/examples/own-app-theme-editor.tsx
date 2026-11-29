import { ThemeEditor, ThemeEditorPanel, themeEditorAppFrameCss } from '@practic/bui-theme-editor'
import '@practic/bui/themes/barebones.css'

/**
 * The README's running-app example: the editor previewing the app it is part of, opened on the app's home page in a
 * frame, so every edit restyles the real pages as you move between them.
 */
export function OwnAppThemeEditor() {
  return (
    <ThemeEditorPanel
      data-key='my-app_theme-editor'
      data-attr='brand'
      previewCss={themeEditorAppFrameCss}
      preview={
        <ThemeEditor.AppFrame
          src='/'
          title='My app, with the edited theme'
        />
      }
    />
  )
}

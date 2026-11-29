import { ThemeEditorPanel, type ThemeEditorStateProps } from '@/components/theme-editor'
import { AppDocsLink, AppHeader } from '@practic/bui/app'
import { persistRegisterLayer } from '@practic/bui/persist'
import { persistLayer } from '@practic/persist'

import '@/index.css'
// the editor's own controls keep the fixed barebones theme; the edited theme reaches only the preview frame
import '@practic/bui/themes/barebones.css'

/**
 * Shows the theme editor beside every `@practic/bui` widget, previewing the edited theme on them.
 *
 * @param props - Editor state, both optional.
 */
export function Demo({ theme, setTheme }: ThemeEditorStateProps = {}) {
  // the widgets and the theme toggle keep their state in @practic/persist's store, like the editor itself; registered
  // here rather than on import, before any child reads the layer, and registering the same layer again changes nothing
  persistRegisterLayer(persistLayer)

  return (
    <AppHeader
      title='Practic Base UI Theme Editor'
      actions={<AppDocsLink />}
    >
      <ThemeEditorPanel
        theme={theme}
        setTheme={setTheme}
      />
    </AppHeader>
  )
}

export default Demo

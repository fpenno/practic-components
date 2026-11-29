import { ThemeEditorPanel } from '@practic/bui-theme-editor'
import { Button } from '@practic/bui'
import '@practic/bui/themes/barebones.css'

// one of your own screens, previewed with the edited theme; its id is what Rules for scrolls to
/**
 * The app's own screen the editor previews instead of the showcase.
 */
function SignIn() {
  return (
    <section
      id='sign-in'
      style={{ display: 'grid', gap: 8, padding: 16 }}
    >
      <h2>Sign in</h2>
      <Button>Continue</Button>
    </section>
  )
}

/**
 * The README's panel example: the editor inside an app's page, previewing the app's own screen and listing only its parts.
 */
export function AppThemeEditor() {
  return (
    <ThemeEditorPanel
      data-key='my-app_theme-editor'
      data-attr='brand'
      preview={<SignIn />}
      previewCss=''
      widgets={[{ id: 'sign-in', title: 'Sign in', parts: ['Button'] }]}
    />
  )
}

import { AppDocsLink, AppHeader, AppNavigation, useHashRoute, type AppNavigationItem } from '@/components/app'
import { PersistDemo } from './persist/persist-demo'
import { ShowcasePage } from './showcase-page'

import '@/index.css'
import '@/components/base-ui/themes/barebones.css'

/** The demo's pages: every widget at the root, and `@practic/persist`'s examples under `#/persist`. */
const demoPages: readonly AppNavigationItem[] = [
  { id: '', label: 'Widgets' },
  { id: 'persist', label: 'Persist' },
]

/**
 * Shows every widget styled by the barebones theme and, under `#/persist`, `@practic/persist`'s examples. To edit a
 * theme while looking at them, use `@practic/bui-theme-editor`.
 */
export function Demo() {
  const [route, navigate] = useHashRoute()
  return (
    <AppHeader
      title='Practic BUI (Base UI)'
      navigation={
        <AppNavigation
          label='Demo pages'
          items={demoPages}
          activeId={route === 'persist' ? 'persist' : ''}
          onNavigate={navigate}
        />
      }
      actions={<AppDocsLink />}
    >
      {route === 'persist' ? <PersistDemo /> : <ShowcasePage />}
    </AppHeader>
  )
}

export default Demo

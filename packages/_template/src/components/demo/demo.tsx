import { AppDocsLink, AppHeader } from '@practic/bui/app'

import '@/index.css'
import '@practic/bui/themes/barebones.css'

/**
 * Shows the package's demo under the header every demo shares.
 */
export function Demo() {
  return (
    <AppHeader
      title='Practic [[template]]'
      actions={<AppDocsLink />}
    >
      <main className='flex flex-col gap-3 p-3'>Demo content</main>
    </AppHeader>
  )
}

export default Demo

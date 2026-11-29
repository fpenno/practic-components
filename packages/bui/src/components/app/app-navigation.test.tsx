import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { AppNavigation } from './app-navigation'
import { useHashRoute } from './use-hash-route'

const items = [
  { id: '', label: 'Widgets' },
  { id: 'persist', label: 'Persist' },
]

/** Navigation driven by the hash route, as an app's header renders it. */
function HashNavigation() {
  const [route, navigate] = useHashRoute()
  return (
    <AppNavigation
      items={items}
      activeId={route}
      onNavigate={navigate}
    />
  )
}

// bun runs these without a DOM, as a server does, so any read of `window` while rendering throws
describe('AppNavigation and useHashRoute on a server', () => {
  test('render the root page, with an empty href for its link and a hash href for the others', () => {
    const html = renderToString(<HashNavigation />)
    expect(html).toContain('href=""')
    expect(html).toContain('href="#/persist"')
    expect(html).toContain('aria-current="page"')
  })
})

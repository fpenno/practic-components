// Added to every page TypeDoc writes (its `customJs` option, which copies this file to `assets/custom.js`): a link back
// to the demo the docs sit beside. TypeDoc writes navigation links' addresses as given, so a relative one would break on
// pages in subfolders and an absolute one wherever the site is not served from the root; the demo is found instead from
// this script's own address, two folders up from `<docs>/assets/`. Docs shown in a frame leave the way back to the page
// framing them, which knows where its demo is: there, two folders up is not the demo.
// A host serving the docs away from their demo, such as one site showing many packages' demos, names it by setting
// `practicDocsDemoHref` before this script runs, relative to this script's folder (`../../../#/my-demo`).
//
// The docs also share the demo's colour mode: the mode chosen with a demo's toggle (`useTheme` from @practic/bui) is
// shown here, and the toggle beside the Demo link changes it for the demo too, as both are served from one origin.
// TypeDoc's own theme setting follows it; without a choice, the docs keep TypeDoc's setting, the system's mode at first.

/* global document, localStorage, URL, window -- a browser script, which the shared ESLint config, written for TypeScript, has no globals for */

// where `useTheme` keeps the choice: the `theme` attribute of the document @practic/persist stores under its default
// key (`persistDefaultKey` from `@practic/persist/core`), as `{ state: { values: { theme } }, version }`
const themeStorageKey = 'practic_bui_default'
// TypeDoc's own setting (`os`, `light` or `dark`), which its page applies before this script runs
const typedocThemeKey = 'tsd-theme'
// the choice is stored with its format's version, as `{ $persistFormat: 1, value }`: the version of
// `themePreferenceFormat` in `@practic/bui`'s `use-theme.ts`, which a change there must change here too
const themeFormatVersion = 1

/** The stored persist document, or an empty one when there is none or it cannot be read. */
const themeDocumentRead = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(themeStorageKey) ?? 'null')
    return stored?.state?.values ? stored : { state: { values: {} }, version: 0 }
  } catch {
    return { state: { values: {} }, version: 0 }
  }
}

/**
 * Shows the docs in a mode, and keeps TypeDoc's setting and its Settings select on it.
 *
 * @param mode - `light`, `dark`, or `os` for the system's.
 */
const themeApply = (mode) => {
  document.documentElement.dataset.theme = mode
  try {
    localStorage.setItem(typedocThemeKey, mode)
  } catch {
    // storage blocked: the mode still shows on this page
  }
  const select = document.getElementById('tsd-theme')
  if (select) select.value = mode
}

/** The mode shown now: the one chosen, or the system's. */
const themeShown = () => {
  const mode = document.documentElement.dataset.theme
  if (mode === 'light' || mode === 'dark') return mode
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/**
 * Stores a mode where the demos read it, keeping every other value of the document.
 *
 * @param mode - `light`, `dark`, or `system`.
 */
const themeStore = (mode) => {
  const stored = themeDocumentRead()
  stored.state.values.theme = { $persistFormat: themeFormatVersion, value: mode }
  try {
    localStorage.setItem(themeStorageKey, JSON.stringify(stored))
  } catch {
    // storage blocked: the choice lasts for this page only
  }
}

// TypeDoc lets a wide table, such as a README's, widen its page, so on a phone the whole page scrolled sideways; as on
// GitHub, a table now scrolls inside its own box instead, and one that fits is unaffected
const tableStyle = document.createElement('style')
tableStyle.textContent = '.tsd-typography table { display: block; max-width: 100%; overflow-x: auto; }'
document.head.append(tableStyle)

const storedTheme = themeDocumentRead().state.values.theme
// stored bare before the choice had a format, or with its version since
const chosen = storedTheme && typeof storedTheme === 'object' && '$persistFormat' in storedTheme ? storedTheme.value : storedTheme
if (chosen === 'light' || chosen === 'dark') themeApply(chosen)
// a choice in TypeDoc's Settings is the demo's choice too
document.getElementById('tsd-theme')?.addEventListener('change', (event) => {
  const mode = event.currentTarget.value
  themeStore(mode === 'light' || mode === 'dark' ? mode : 'system')
})

if (window.self === window.top) {
  const demoLink = document.createElement('a')
  demoLink.href = new URL(window.practicDocsDemoHref ?? '../../', document.currentScript.src).href
  demoLink.textContent = 'Demo'

  // a demo's toggle, as @practic/bui's `ThemeToggle` draws it: pressed in dark mode, the moon then, the sun otherwise
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.setAttribute('aria-label', 'Dark mode')
  Object.assign(toggle.style, {
    padding: '0 0.25rem',
    border: '0',
    background: 'none',
    color: 'inherit',
    font: 'inherit',
    cursor: 'pointer',
  })
  /** Shows the mode on the toggle. */
  const toggleShow = () => {
    const isDark = themeShown() === 'dark'
    toggle.setAttribute('aria-pressed', String(isDark))
    // U+FE0E asks for the plain text glyph rather than a coloured emoji
    toggle.textContent = isDark ? '☾' : '☀︎'
  }
  toggle.addEventListener('click', () => {
    const mode = themeShown() === 'dark' ? 'light' : 'dark'
    themeApply(mode)
    themeStore(mode)
    toggleShow()
  })
  document.getElementById('tsd-theme')?.addEventListener('change', toggleShow)
  toggleShow()

  // a group of their own after TypeDoc's toolbar links, which it hides on small screens for its menu: these two are
  // short, so they stay in the toolbar at every width, and the title gives way, ending in "…" when it must
  const actions = document.createElement('div')
  Object.assign(actions.style, { display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: '0', marginRight: '1rem' })
  actions.append(demoLink, toggle)
  document.getElementById('tsd-toolbar-links')?.after(actions)
  const title = document.querySelector('.tsd-toolbar-contents > .title')
  if (title instanceof window.HTMLElement) {
    Object.assign(title.style, { minWidth: '0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' })
  }
}

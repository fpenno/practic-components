import { themeBuiltins, type ThemeEditorTheme } from '@practic/bui-theme-editor'
import { Demo as ThemeEditor } from '@practic/bui-theme-editor/demo'
import { useState } from 'react'

/**
 * The README's quick start: the theme editor page, loading a theme given in code and reporting every edit back to it.
 */
export function ThemeEditorPage() {
  // optional: the theme to start from, such as your own file imported with `?raw`; here a copy of barebones
  const [theme, setTheme] = useState<ThemeEditorTheme>({ name: 'brand', css: themeBuiltins['barebones'] ?? '' })

  return (
    <ThemeEditor
      theme={theme}
      // optional: receives the edited file on mount and after every change, to keep in state, storage or a dev server
      setTheme={(next) => {
        setTheme(next)
        localStorage.setItem(`theme:${next.name}`, next.css)
      }}
    />
  )
}

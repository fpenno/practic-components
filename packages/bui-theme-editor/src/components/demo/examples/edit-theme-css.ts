import { themeBuiltins, themeCheckFile, themeEditCss } from '@practic/bui-theme-editor/core'

// a rounder variant of barebones, made in a Bun build script rather than in the editor
const rounded = themeEditCss(themeBuiltins['barebones'] ?? '', {
  ':root': { '--radius': '0.75rem' },
  '.Button': { padding: '0.5rem 1rem' },
})

console.log(themeCheckFile({ name: 'rounded', css: rounded }).length === 0 ? rounded : 'not a valid theme')

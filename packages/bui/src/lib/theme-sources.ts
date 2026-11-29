// raw file contents, resolved at build time, keyed by path
const themeFiles = import.meta.glob<string>('../components/base-ui/themes/*.css', { query: '?raw', import: 'default', eager: true })

/**
 * The package's theme files as text, by name (such as `barebones`), including `_template` as a blank starting point.
 * Tools that read or edit themes, such as `@practic/bui-theme-editor`, load them from here.
 */
export const themeSources: Record<string, string> = Object.fromEntries(
  Object.entries(themeFiles).map(([file, text]) => [file.slice(file.lastIndexOf('/') + 1, -'.css'.length), text]),
)

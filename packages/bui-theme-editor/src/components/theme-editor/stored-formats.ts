import type { ThemeCssEdits } from '@practic/bui/lib'
import { persistFormat, type PersistStorable } from '@practic/persist'
import { cssValueKinds, type CssValueKind } from '@practic/bui/widgets/css'

// How each value the theme editor stores is written and read back across releases, with `persistFormat`: version 1 is
// the value as releases before formats stored it (version 0) with its version added, so both read the same way. A
// value this release cannot read shows as its initial one, as does one a newer release wrote. A release that changes a
// value's shape raises its version, reads every earlier one, and adds its fixture (`fixtures/<release>.json`).

/** The theme files loaded into the editor, by name: each file's CSS and how many times it was loaded. */
export type ThemeEditorLoadedThemes = Record<string, { css: string; revision: number }>

/** The kinds chosen in the value dialog, by selector and property, kept beside the edits and out of the theme file. */
export type ThemeEditorValueKindChoices = Record<string, Record<string, CssValueKind>>

/**
 * Narrows a stored value to a plain object, as persist reads objects back (a `Map`, a `Date` or an array is not one).
 *
 * @param value - The stored value.
 */
const isStoredObject = (value: PersistStorable | undefined): value is { [key: string]: PersistStorable } =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype

/**
 * Reads a stored record by key, keeping each entry `read` accepts and leaving out the rest.
 *
 * @param stored - The stored record.
 * @param read - Reads one entry, or nothing for one to leave out.
 */
function storedRecord<T>(stored: PersistStorable, read: (entry: PersistStorable) => T | undefined): Record<string, T> | undefined {
  if (!isStoredObject(stored)) return undefined
  return Object.fromEntries(
    Object.entries(stored).flatMap(([key, entry]) => {
      const value = read(entry)
      return value === undefined ? [] : [[key, value] as const]
    }),
  )
}

/** How the loaded theme files are stored; a file whose CSS or revision cannot be read is left out. */
export const themeEditorLoadedFormat = persistFormat<ThemeEditorLoadedThemes>({
  version: 1,
  read: (stored) =>
    storedRecord(stored, (entry) =>
      isStoredObject(entry) &&
      typeof entry.css === 'string' &&
      typeof entry.revision === 'number' &&
      Number.isInteger(entry.revision) &&
      entry.revision > 0
        ? { css: entry.css, revision: entry.revision }
        : undefined,
    ),
})

/** How the selected theme's name is stored; a name no theme has is the editor's to replace. */
export const themeEditorThemeNameFormat = persistFormat<string>({
  version: 1,
  read: (stored) => (typeof stored === 'string' ? stored : undefined),
})

/**
 * How a theme's edits are stored: by selector, each declaration's value (`null` removes one), or `null` to remove the
 * rule. A declaration whose value cannot be read is left out.
 */
export const themeEditorEditsFormat = persistFormat<ThemeCssEdits>({
  version: 1,
  read: (stored) =>
    storedRecord(stored, (rule) =>
      rule === null ? null : storedRecord(rule, (value) => (typeof value === 'string' || value === null ? value : undefined)),
    ),
})

/** How the value dialog's chosen kinds are stored; a kind this release does not know is left out. */
export const themeEditorValueKindsFormat = persistFormat<ThemeEditorValueKindChoices>({
  version: 1,
  read: (stored) => storedRecord(stored, (properties) => storedRecord(properties, (kind) => cssValueKinds.find((candidate) => candidate === kind))),
})

/** How the panel's selected widget is stored: its id, or `null` for none. */
export const themeEditorWidgetFormat = persistFormat<string | null>({
  version: 1,
  read: (stored) => (typeof stored === 'string' || stored === null ? stored : undefined),
})

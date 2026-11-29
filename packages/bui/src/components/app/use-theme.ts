import { usePersistedState } from '@/components/persist'
import { persistFormat } from '@practic/persist/core'
import { buiCopyRegister } from '@/lib/copies'
import { useLayoutEffect, useSyncExternalStore } from 'react'

/** The colour mode a page is shown in. */
export type Theme = 'light' | 'dark'

/** A chosen mode, or `system` to follow the operating system's preference. */
export type ThemePreference = Theme | 'system'

const darkQuery = '(prefers-color-scheme: dark)'

const readSystemDark = () => window.matchMedia(darkQuery).matches

/**
 * Notifies `useTheme` when the operating system's preference changes.
 *
 * @param listener - Called when the preference may have changed.
 */
const subscribeToSystem = (listener: () => void) => {
  buiCopyRegister()
  const media = window.matchMedia(darkQuery)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}

/**
 * Shows a document in a colour mode: a `dark` class for Tailwind's `dark:` variant, and `color-scheme` for
 * `light-dark()` and system colours such as `Canvas`.
 *
 * @param root - The document's root element.
 * @param theme - Mode to show.
 */
export function themeApplyColorMode(root: HTMLElement, theme: Theme) {
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

/**
 * How the colour-mode choice is stored: version 1 is the `light`, `dark` or `system` earlier releases stored bare, with
 * its version added. Any other stored value means no choice, and reads as `system`. The docs pages' script
 * (`typedoc-demo-link.js` in the package template's shared setup) reads and writes the same value, at the same version.
 */
export const themePreferenceFormat = persistFormat<ThemePreference>({
  version: 1,
  read: (stored) => (stored === 'light' || stored === 'dark' || stored === 'system' ? stored : undefined),
})

/**
 * Shares the page's colour mode: the stored choice, or the system preference until one is made. The choice is stored
 * through the registered persistence layer (`localStorage` by default) under the `theme` attribute. The mode is applied
 * to `<html>` as a `dark` class (for Tailwind's `dark:` variant) and as `color-scheme` (for `light-dark()` and system
 * colours such as `Canvas`), so pages and themes follow it.
 *
 * @returns The mode shown, the stored preference, and ways to change them.
 */
export function useTheme() {
  const { value: preference, setValue: setPreference } = usePersistedState<ThemePreference>({
    attr: 'theme',
    initialValue: 'system',
    format: themePreferenceFormat,
  })
  const systemDark = useSyncExternalStore(subscribeToSystem, readSystemDark, () => false)
  const theme: Theme = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference

  // before paint, so a stored choice that differs from the system does not flash
  useLayoutEffect(() => themeApplyColorMode(document.documentElement, theme), [theme])

  return {
    theme,
    preference,
    setPreference,
    toggleTheme: () => setPreference(theme === 'dark' ? 'light' : 'dark'),
  }
}

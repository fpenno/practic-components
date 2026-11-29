import type { ThemeEditorLabels } from './theme-editor'
import type { ThemeEditorPanelLabels } from './theme-editor-panel'

/**
 * The texts a `labels` prop may replace: any of them, and any of the copy button's, while the rest stay in English.
 * `ThemeEditor.Root` takes its parts' texts, `ThemeEditorPanel` the panel's as well.
 */
export type ThemeEditorLabelsInput<Labels extends ThemeEditorLabels = ThemeEditorLabels> = Partial<Omit<Labels, 'copy'>> & {
  copy?: Partial<Labels['copy']>
}

/**
 * Every text the editor and its panel show, in English: what they show unless their `labels` replace some, and the base
 * of a translation.
 */
export const themeEditorLabelsEn: ThemeEditorPanelLabels = {
  theme: 'Theme',
  load: 'Load',
  removeTheme: 'Remove',
  removeThemeTitle: (name) => `Remove the theme "${name}"?`,
  removeThemeDescription: 'It was loaded, so its file and edits are dropped from the editor. Download it first to keep it.',
  remove: 'Remove',
  cancel: 'Cancel',
  copy: { idle: 'Copy', copied: 'Copied', failed: 'Copy failed' },
  download: 'Download',
  loadRefused: (name) => `${name} does not follow the theme template, so it was not loaded:`,
  newSelector: 'New selector',
  addRule: 'Add rule',
  selectorTaken: 'This selector already has a rule',
  selectorUnknownPart: 'Start with a part class of the theme, such as .Button, or with :root',
  baseUiSets: 'Base UI sets',
  themeTokens: 'Theme tokens',
  baseUiVariables: 'Base UI variables',
  propertyValue: (property) => `${property} value`,
  removeProperty: (property) => `Remove ${property}`,
  property: 'Property',
  propertyPlaceholder: 'property',
  value: 'Value',
  valuePlaceholder: 'value',
  add: 'Add',
  reset: 'Reset',
  commentOut: 'Comment out',
  deleteRule: 'Delete rule',
  allWidgets: 'All widgets',
  rulesFor: 'Rules for',
  themeFile: 'Theme file',
  tailwindNotice: (
    <>
      This theme uses <code>@apply</code>, so it is not plain CSS: process it with Tailwind before using it.
    </>
  ),
  preview: 'Theme preview',
}

/**
 * The texts the editor shows: those its `labels` give, over the English ones, so a caller replaces only what it words
 * differently, and texts a newer version adds show in English until the caller words them.
 *
 * @param labels - The texts given, any of them.
 */
export function themeEditorLabelsResolve(labels: ThemeEditorLabelsInput<ThemeEditorPanelLabels> = {}): ThemeEditorPanelLabels {
  return { ...themeEditorLabelsEn, ...labels, copy: { ...themeEditorLabelsEn.copy, ...labels.copy } }
}

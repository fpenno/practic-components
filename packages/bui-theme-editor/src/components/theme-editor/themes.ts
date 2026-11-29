import {
  themeCssApplyEdits,
  themeCssCheck,
  themeCssGetLeadingClass,
  themeCssGetScaffoldSelectors,
  themeCssGetTemplateEntries,
  themeCssNormalizeSelector,
  themeCssParse,
  themeCssParseBody,
  themeCssSerialize,
  themeSources,
  type ThemeCss,
  type ThemeCssEdits,
  type ValidationResult,
} from '@practic/bui/lib'

/** The themes `@practic/bui` ships, by name (such as `barebones`), including `_template` as a blank starting point. */
export const themeBuiltins: Record<string, string> = themeSources

const template = themeCssParse(themeBuiltins['_template'] ?? '')

/** Selectors with a scaffold in `_template.css`, which edits comment back instead of deleting. */
export const themeTemplateSelectors = themeCssGetScaffoldSelectors(template)

// the template's selectors in order, which every theme the editor loads must follow
const templateEntries = themeCssGetTemplateEntries(template).entries

/** Why a new selector was refused: it has a rule already, or it extends no part of the theme and is no `:root` block. */
export type ThemeSelectorRefusal = 'taken' | 'unknown-part'

/** What {@link themeCheckNewSelector} answers: the selector to add, or why it cannot be added. */
export type ThemeSelectorCheck = ValidationResult<string> & ({ ok: true } | { ok: false; reason: ThemeSelectorRefusal })

/** A theme file: the name it is saved under (Download writes `<name>.css`) and its CSS. */
export type ThemeEditorTheme = { name: string; css: string }

/**
 * Check a theme file against the theme contract `@practic/bui`'s `check:themes` enforces: every template selector once,
 * in template order, commented or active, with only `:root` token blocks and rules extending a part added.
 *
 * @param theme - Theme to check.
 * @returns Why the theme cannot be loaded, or an empty list when it can.
 */
export function themeCheckFile({ name, css }: ThemeEditorTheme): string[] {
  if (!name.trim()) return ['A theme needs a name.']
  try {
    return themeCssCheck(name, themeCssParse(css), templateEntries)
  } catch (error) {
    return [`${name}: ${error instanceof Error ? error.message : String(error)}`]
  }
}

/**
 * Apply edits to a theme file and return the edited file, exactly as the editor would save it: template rules keep
 * their place, and removing one comments it back into its scaffold. Lets a script or CI job produce theme variants
 * without the UI.
 *
 * @param css - Theme file to edit.
 * @param edits - Declarations to set (`null` removes one) per selector, or `null` to remove a rule.
 */
export function themeEditCss(css: string, edits: ThemeCssEdits): string {
  return themeCssSerialize(themeCssApplyEdits(themeCssParse(css), edits, themeTemplateSelectors))
}

/**
 * List the custom properties a theme's `:root` blocks define, which its values can reference with `var()`. Each is
 * listed once, even when several blocks set it (`:root` and `:root.dark` both setting `--danger`).
 *
 * @param theme - Theme file, or the theme already parsed.
 */
export function themeGetTokens(theme: string | ThemeCss): string[] {
  const { nodes } = typeof theme === 'string' ? themeCssParse(theme) : theme
  const tokens = nodes
    .flatMap((node) => (node.kind === 'rule' && node.selector.startsWith(':root') ? themeCssParseBody(node.body) : []))
    .flatMap((item) => (item.kind === 'declaration' && item.property.startsWith('--') ? [item.property] : []))
  return [...new Set(tokens)]
}

/**
 * Check a selector for a new rule, as `ThemeEditor.AddRule` does: it must be new, and either extend a part the theme
 * already has a rule for (such as `.Button:hover`) or be a `:root` token block.
 *
 * @param selectors - Selectors the theme has rules or scaffolds for.
 * @param selector - Selector as typed.
 * @returns The selector with its whitespace normalized, or why it cannot be added: in English for code, and as a `reason`
 *   an interface words in its own language.
 */
export function themeCheckNewSelector(selectors: string[], selector: string): ThemeSelectorCheck {
  const normalized = themeCssNormalizeSelector(selector)
  const part = themeCssGetLeadingClass(normalized)

  if (selectors.includes(normalized)) return { ok: false, reason: 'taken', error: 'This selector already has a rule' }
  if (!normalized.startsWith(':root') && !selectors.some((existing) => part !== undefined && existing === part)) {
    return { ok: false, reason: 'unknown-part', error: 'Start with a part class of the theme, such as .Button, or with :root' }
  }
  return { ok: true, value: normalized }
}

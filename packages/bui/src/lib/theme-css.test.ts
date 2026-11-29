import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import {
  themeCssApplyEdits,
  themeCssGetScaffoldSelectors,
  themeCssIsValidDeclaration,
  themeCssParse,
  themeCssParseBody,
  themeCssRequiresTailwind,
  themeCssSerialize,
  type ThemeCssEdits,
} from './theme-css'

const themesRoot = path.join(import.meta.dir, '../components/base-ui/themes')
const template = await readFile(path.join(themesRoot, '_template.css'), 'utf8')
const barebones = await readFile(path.join(themesRoot, 'barebones.css'), 'utf8')
const templateSelectors = themeCssGetScaffoldSelectors(themeCssParse(template))

/**
 * Applies edits to theme text and returns the resulting text.
 *
 * @param text - Theme file contents.
 * @param edits - Values to set per selector.
 * @param selectors - Selectors that have a scaffold in the template.
 */
const edit = (text: string, edits: ThemeCssEdits, selectors?: ReadonlySet<string>) =>
  themeCssSerialize(themeCssApplyEdits(themeCssParse(text), edits, selectors))

describe('themeCssParse', () => {
  test.each([
    ['_template.css', template],
    ['barebones.css', barebones],
  ])('round-trips %s exactly', (_, text) => {
    expect(themeCssSerialize(themeCssParse(text))).toBe(text)
  })

  test('reports the line each node starts on', () => {
    const lines = template.split('\n')
    for (const node of themeCssParse(template).nodes) {
      expect(lines[node.line - 1]).toStartWith(node.raw.split('\n')[0] ?? '')
    }
  })

  test('rejects nested rules and at-rules', () => {
    expect(() => themeCssParse('.A {\n  &:hover { color: red; }\n}')).toThrow('Nested rules')
    expect(() => themeCssParse('@media (width > 1px) {\n}')).toThrow('At-rules')
  })
})

describe('themeCssParseBody', () => {
  test('keeps semicolons inside parentheses and strings', () => {
    expect(themeCssParseBody(`\n  /* --x: ; */\n  background: url(data:image/png;base64,AA);\n  content: 'a;b';\n`)).toEqual([
      { kind: 'comment', text: '--x: ;' },
      { kind: 'declaration', property: 'background', value: 'url(data:image/png;base64,AA)' },
      { kind: 'declaration', property: 'content', value: "'a;b'" },
    ])
  })
})

describe('themeCssRequiresTailwind', () => {
  test('flags themes that use @apply', () => {
    expect(themeCssRequiresTailwind(barebones)).toBe(false)
    expect(themeCssRequiresTailwind('.Button {\n  @apply px-2;\n}')).toBe(true)
  })
})

describe('themeCssApplyEdits', () => {
  test('uncomments a scaffold in place when it gains a declaration', () => {
    const result = edit(template, { '.AccordionRoot': { display: 'flex' } })

    expect(result).toBe(template.replace('/* .AccordionRoot {} */', '.AccordionRoot {\n  display: flex;\n}'))
  })

  test('keeps runtime variables as comments when activating', () => {
    const result = edit(template, { '.AccordionPanel': { height: 'var(--accordion-panel-height)' } })

    expect(result).toContain(
      '.AccordionPanel {\n  /* --accordion-panel-height: ; */\n  /* --accordion-panel-width: ; */\n  height: var(--accordion-panel-height);\n}',
    )
    expect(result).not.toContain('/* .AccordionPanel {\n')
  })

  test('comments a rule again when its last declaration is removed', () => {
    const active = edit(template, { '.AccordionPanel': { height: 'auto' }, '.Button': { padding: '0' } })

    expect(edit(active, { '.AccordionPanel': { height: null }, '.Button': { padding: null } })).toBe(template)
  })

  test('edits existing declarations in place and appends new ones', () => {
    const result = edit(barebones, { '.Button': { border: 'none', color: 'red' } })

    expect(result).toContain(
      '.Button {\n  padding: 0.25rem 0.75rem;\n  border: none;\n  border-radius: var(--radius);\n  cursor: pointer;\n  color: red;\n}',
    )
  })

  test('edits tokens in the leading :root block', () => {
    expect(edit(barebones, { ':root': { '--radius': '0' } })).toContain('  --radius: 0;\n')
  })

  test('comments a template rule back into its scaffold when its entry is null', () => {
    expect(edit(barebones, { '.Button': null })).toContain('/* .Button {} */\n.Button[data-disabled] {')
  })

  test('inserts a new selector at the end of its part', () => {
    const result = edit(template, { '.Button:hover': { color: 'red' } }, templateSelectors)

    expect(result).toContain('/* .Button[data-disabled] {} */\n.Button:hover {\n  color: red;\n}\n\n/* .CheckboxRoot {} */')
  })

  test('inserts a :root block at the top of a theme without one', () => {
    expect(edit(template, { ':root': { '--radius': '0' } }, templateSelectors)).toStartWith(':root {\n  --radius: 0;\n}\n\n/* .AccordionRoot {} */')
  })

  test('skips selectors whose part the theme does not know', () => {
    expect(edit(template, { '.Unknown:hover': { color: 'red' } }, templateSelectors)).toBe(template)
  })

  test('keeps an extra rule empty when it loses its last declaration, and deletes it when its entry is null', () => {
    const selector = ".Separator[data-orientation='vertical']"
    const declarations = { width: null, height: null, 'align-self': null }

    expect(edit(barebones, { [selector]: declarations }, templateSelectors)).toContain(`${selector} {\n}\n`)
    expect(edit(barebones, { [selector]: null }, templateSelectors)).toBe(
      barebones.replace(/\n\.Separator\[data-orientation='vertical'\] \{[^}]*\}/, ''),
    )
  })

  test('writes Tailwind utilities as @apply and removes them like any declaration', () => {
    const applied = edit(template, { '.Button': { '@apply': 'px-2 hover:bg-red-500', color: 'red' } }, templateSelectors)

    expect(applied).toContain('.Button {\n  @apply px-2 hover:bg-red-500;\n  color: red;\n}')
    expect(edit(applied, { '.Button': { '@apply': 'px-4' } }, templateSelectors)).toContain('  @apply px-4;\n')
    expect(edit(applied, { '.Button': { '@apply': null, color: null } }, templateSelectors)).toBe(template)
  })

  test('trims typed values and ignores a whitespace-only @apply', () => {
    // a space typed into an empty class field was once persisted and broke the editor on every load
    const result = edit(barebones, { '.AvatarImage': { '@apply': ' ' }, '.Button': { '@apply': 'px-2 ', color: ' red ' } }, templateSelectors)

    expect(result).toContain('.AvatarImage {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}')
    expect(result).toContain('  @apply px-2;\n  color: red;\n')
    for (const node of themeCssParse(result).nodes) {
      if (node.kind === 'rule') expect(() => themeCssParseBody(node.body)).not.toThrow()
    }
  })

  test('leaves untouched nodes byte for byte', () => {
    const result = edit(barebones, { '.Button': { color: 'red' } })

    expect(result.replace(/\.Button \{[^}]*\}/, '')).toBe(barebones.replace(/\.Button \{[^}]*\}/, ''))
  })
})

describe('themeCssIsValidDeclaration', () => {
  test('accepts values that stay one declaration', () => {
    expect(themeCssIsValidDeclaration('color', 'red ')).toBe(true)
    expect(themeCssIsValidDeclaration('color', '')).toBe(true)
    expect(themeCssIsValidDeclaration('background', 'url(data:image/png;base64,AA)')).toBe(true)
    expect(themeCssIsValidDeclaration('@apply', 'px-2 ')).toBe(true)
    expect(themeCssIsValidDeclaration('@apply', ' ')).toBe(true)
  })

  test('refuses values that would corrupt the theme', () => {
    expect(themeCssIsValidDeclaration('color', 'red; x')).toBe(false)
    expect(themeCssIsValidDeclaration('color', 'red {')).toBe(false)
    expect(themeCssIsValidDeclaration('color', 'red /* note')).toBe(false)
    expect(themeCssIsValidDeclaration('@apply', 'px-2; color: red')).toBe(false)
  })
})

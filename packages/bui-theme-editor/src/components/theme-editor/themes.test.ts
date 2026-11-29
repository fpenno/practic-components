import { describe, expect, test } from 'bun:test'
import { themeBuiltins, themeCheckFile, themeCheckNewSelector, themeEditCss, themeGetTokens } from './themes'

const barebones = themeBuiltins.barebones ?? ''

describe('the built-in themes', () => {
  test('both pass the theme contract they ship under', () => {
    expect(Object.keys(themeBuiltins).sort()).toEqual(['_template', 'barebones'])
    for (const [name, css] of Object.entries(themeBuiltins)) expect(themeCheckFile({ name, css })).toEqual([])
  })
})

describe('themeCheckFile', () => {
  test('refuses a theme that lost a template rule', () => {
    const without = barebones.replace(/\n\.AccordionItem \{[^}]*\}/, '')
    expect(without).not.toBe(barebones)
    expect(themeCheckFile({ name: 'broken', css: without }).length).toBeGreaterThan(0)
  })
})

describe('themeEditCss', () => {
  test('sets a declaration in a template rule, and the result still passes the contract', () => {
    const edited = themeEditCss(barebones, { '.AccordionItem': { 'border-bottom': '2px solid red' } })
    expect(edited).toMatch(/\.AccordionItem \{[^}]*border-bottom: 2px solid red/)
    expect(themeCheckFile({ name: 'edited', css: edited })).toEqual([])
  })

  test('comments a removed template rule back into its scaffold instead of deleting it', () => {
    const edited = themeEditCss(barebones, { '.AccordionItem': null })
    expect(edited).not.toMatch(/^\.AccordionItem \{/m)
    expect(edited).toMatch(/\/\* \.AccordionItem \{/)
    expect(themeCheckFile({ name: 'edited', css: edited })).toEqual([])
  })

  test('removes one declaration with null, leaving the rest of the rule', () => {
    const set = themeEditCss(barebones, { '.AccordionItem': { color: 'red', 'border-bottom': '1px solid blue' } })
    const removed = themeEditCss(set, { '.AccordionItem': { color: null } })
    expect(removed).toMatch(/\.AccordionItem \{[^}]*border-bottom: 1px solid blue/)
    expect(removed).not.toMatch(/\.AccordionItem \{[^}]*color: red/)
  })
})

describe('themeGetTokens', () => {
  test("lists the custom properties of the theme's :root blocks once each", () => {
    const tokens = themeGetTokens(barebones)
    expect(tokens).toContain('--surface')
    expect(new Set(tokens).size).toBe(tokens.length)
  })

  test('lists a token set in both :root and :root.dark once', () => {
    const css = ':root { --a: 1px; --shared: red; }\n:root.dark { --shared: blue; }'
    expect(themeGetTokens(css)).toEqual(['--a', '--shared'])
  })
})

describe('themeCheckNewSelector', () => {
  const selectors = ['.Button', '.AccordionItem', ':root']

  test('accepts a state of a part the theme has, with its whitespace normalized', () => {
    expect(themeCheckNewSelector(selectors, '  .Button:hover  ')).toMatchObject({ ok: true, value: '.Button:hover' })
  })

  test('accepts a :root token block', () => {
    expect(themeCheckNewSelector(selectors, ':root.dark')).toMatchObject({ ok: true })
  })

  test('refuses a selector the theme has a rule for, and one extending no part of it', () => {
    expect(themeCheckNewSelector(selectors, '.Button')).toMatchObject({ ok: false, reason: 'taken' })
    expect(themeCheckNewSelector(selectors, '.Unknown')).toMatchObject({ ok: false, reason: 'unknown-part' })
  })
})

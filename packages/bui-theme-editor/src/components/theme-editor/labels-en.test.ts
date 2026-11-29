import { describe, expect, test } from 'bun:test'
import { themeEditorLabelsEn, themeEditorLabelsResolve } from './labels-en'

describe('themeEditorLabelsResolve', () => {
  test('gives the English labels when none are passed', () => {
    expect(themeEditorLabelsResolve()).toEqual(themeEditorLabelsEn)
  })

  test('rewords one text, keeping every other in English, inside a group too', () => {
    const labels = themeEditorLabelsResolve({ load: 'Carregar', copy: { copied: 'Copiado' } })
    expect(labels.load).toBe('Carregar')
    expect(labels.theme).toBe(themeEditorLabelsEn.theme)
    expect(labels.copy).toEqual({ ...themeEditorLabelsEn.copy, copied: 'Copiado' })
  })
})

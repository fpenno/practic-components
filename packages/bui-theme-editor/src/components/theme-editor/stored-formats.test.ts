import { describe, expect, spyOn, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { persistReadDocument } from '@practic/persist/core'
import packageJson from '../../../package.json' with { type: 'json' }
import values from './fixtures/values.json' with { type: 'json' }
import {
  themeEditorEditsFormat,
  themeEditorLoadedFormat,
  themeEditorThemeNameFormat,
  themeEditorValueKindsFormat,
  themeEditorWidgetFormat,
} from './stored-formats'

// Every value the theme editor stores, as each release stored it: one stored document per release in `fixtures/`, each
// value under its own name, which every later release must still read to the values in `fixtures/values.json`. A release that
// changes a value's shape adds its own file.

/** Each stored value's format, by the name the fixtures give it. */
const formats = {
  loaded: themeEditorLoadedFormat,
  themeName: themeEditorThemeNameFormat,
  edits: themeEditorEditsFormat,
  valueKinds: themeEditorValueKindsFormat,
  widget: themeEditorWidgetFormat,
} as const

const fixturesRoot = path.join(import.meta.dirname, 'fixtures')
const releases = readdirSync(fixturesRoot).filter((file) => /^\d+\.\d+\.\d+\.json$/.test(file))

describe('the values the theme editor stores', () => {
  test('have a fixture for this release, holding every value', () => {
    expect(releases).toContain(`${packageJson.version}.json`)
    expect(Object.keys(values).sort()).toEqual(Object.keys(formats).sort())
  })

  for (const file of releases) {
    // one stored document per release, each value under its own name
    const stored = persistReadDocument(readFileSync(path.join(fixturesRoot, file), 'utf8'))
    for (const [name, format] of Object.entries(formats)) {
      test(`${name}, stored by ${path.basename(file, '.json')}, reads as this release shows it`, () => {
        const value = stored[name]
        expect(value).toBeDefined()
        // compared as plain data: the samples are JSON, typed more loosely than the values they stand for
        const read: object | string | null | undefined = value === undefined ? undefined : format.decode(value)
        expect(read).toEqual(values[name as keyof typeof values])
      })
    }
  }

  test('drop what they cannot show where the rest still reads, and refuse what is not theirs at all', () => {
    const loaded: object | undefined = themeEditorLoadedFormat.decode({
      ...values.loaded,
      broken: { css: 1, revision: 1 },
      old: { css: '', revision: 0 },
    })
    expect(loaded).toEqual(values.loaded)
    expect(themeEditorEditsFormat.decode({ '.Button': { color: 3, padding: '1rem' } })).toEqual({ '.Button': { padding: '1rem' } })
    expect(themeEditorValueKindsFormat.decode({ '.Button': { color: 'paint', padding: 'length' } })).toEqual({ '.Button': { padding: 'length' } })
    expect(themeEditorThemeNameFormat.decode(42)).toBeUndefined()
    expect(themeEditorWidgetFormat.decode(['accordion'])).toBeUndefined()
    expect(themeEditorLoadedFormat.decode('rounded')).toBeUndefined()
  })

  test('from a newer release are left alone, read as their initial values, and said once', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(themeEditorWidgetFormat.decode({ $persistFormat: themeEditorWidgetFormat.version + 1, value: 'accordion' })).toBeUndefined()
    expect(themeEditorWidgetFormat.decode({ $persistFormat: themeEditorWidgetFormat.version + 1, value: 'button' })).toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })
})

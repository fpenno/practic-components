import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { persistReadDocument } from '@practic/persist/core'
import packageJson from '../../../package.json' with { type: 'json' }
import { themePreferenceFormat } from './use-theme'

// The colour-mode choice as each release stored it: one stored document per release in `fixtures/`, which every later
// release must still read, each written from the choice `dark`. A release that changes the stored shape adds its own.

const fixturesRoot = path.join(import.meta.dirname, 'fixtures')
const releases = readdirSync(fixturesRoot).filter((file) => /^\d+\.\d+\.\d+\.json$/.test(file))

describe('the stored colour-mode choice', () => {
  test('has a fixture for this release', () => {
    expect(releases).toContain(`${packageJson.version}.json`)
  })

  for (const file of releases) {
    test(`stored by ${path.basename(file, '.json')} reads as the same choice`, () => {
      const stored = persistReadDocument(readFileSync(path.join(fixturesRoot, file), 'utf8')).theme
      expect(stored === undefined ? undefined : themePreferenceFormat.decode(stored)).toBe('dark')
    })
  }

  test('reads any other value as no choice, which shows as the system mode', () => {
    expect(themePreferenceFormat.decode('sepia')).toBeUndefined()
    expect(themePreferenceFormat.decode({ $persistFormat: 1, value: 42 })).toBeUndefined()
  })
})

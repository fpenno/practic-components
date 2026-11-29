import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import packageJson from '../../package.json' with { type: 'json' }
import { persistReadDocument, persistWriteDocument } from './document'
import type { PersistStorableValues } from './storable'

// Documents as each release wrote them, one file per release in `fixtures/`, which every later release must still read
// to the values written: stored data outlives the code that stored it. Each release adds its own, written by
// `persistWriteDocument` from the values below (or the values its release note gives, when they change).

/** The values every fixture so far was written from: one of each kind the contract stores. */
const sampleValues: PersistStorableValues = {
  email: 'ada@example.com',
  count: 3,
  flags: [true, false, null],
  numbers: [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0, 1.5],
  big: 12345678901234567890n,
  holes: [undefined, 'x'],
  when: new Date('2026-11-04T09:30:00.000Z'),
  never: new Date(Number.NaN),
  pattern: /stand-?up/giu,
  link: new URL('https://example.com/a?b=1#c'),
  byId: new Map<string, { title: string }>([['one', { title: 'Review' }]]),
  tags: new Set(['a', 'b']),
  buffer: new Uint8Array([1, 2, 255]).buffer,
  bytes: new Uint8Array([1, 2, 255]),
  floats: new Float64Array([0.5, -2]),
  bigs: new BigInt64Array([-1n, 2n]),
  // an object of the app's own that happens to use the tag's name
  tagged: { $persist: 'mine', value: 1 },
}

/** What each release's fixture was written from, by release. */
const writtenBy: Record<string, PersistStorableValues> = { '0.10.0': sampleValues, '1.0.0': sampleValues }

const fixturesRoot = path.join(import.meta.dirname, 'fixtures')
const fixtures = readdirSync(fixturesRoot)
  .filter((file) => file.endsWith('.json'))
  .map((file) => ({ release: path.basename(file, '.json'), text: readFileSync(path.join(fixturesRoot, file), 'utf8') }))

describe('documents stored by earlier releases', () => {
  test.each(fixtures)('$release reads back to the values it was written from', ({ release, text }) => {
    // an invalid date is compared on its own: `toEqual` finds no two of them equal, their times being `NaN`
    const { never, ...read } = persistReadDocument(text)
    const written = Object.fromEntries(Object.entries(writtenBy[release] ?? {}).filter(([key]) => key !== 'never'))
    expect(read).toEqual(written)
    expect(never instanceof Date && Number.isNaN(never.getTime())).toBe(true)
  })

  test('this release has its fixture, and writes exactly it', () => {
    const own = fixtures.find(({ release }) => release === packageJson.version)
    // a release without a fixture: add `fixtures/<version>.json`, written by `persistWriteDocument`
    expect(own?.release).toBe(packageJson.version)
    // the format changed without a new `persistDocumentVersion` and its migration, or the fixture was edited by hand
    expect(JSON.parse(persistWriteDocument(writtenBy[packageJson.version] ?? sampleValues))).toEqual(JSON.parse(own?.text ?? 'null'))
  })
})

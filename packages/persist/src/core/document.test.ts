import { describe, expect, test } from 'bun:test'
import {
  persistDocumentMigrate,
  persistDocumentVersion,
  type PersistDocumentMigration,
  persistIsNewerDocument,
  persistReadDocument,
  persistWriteDocument,
} from './document'

describe('persist documents', () => {
  test('write the envelope @practic/persist stores', () => {
    expect(JSON.parse(persistWriteDocument({ autocomplete: 'Orange' }))).toEqual({
      state: { values: { autocomplete: 'Orange' } },
      version: persistDocumentVersion,
    })
  })

  test('read what @practic/persist stored', () => {
    expect(persistReadDocument('{"state":{"values":{"autocomplete":"Orange"}},"version":0}')).toEqual({ autocomplete: 'Orange' })
  })

  test('round-trip values', () => {
    const values = { checkbox: true, slider: 42, tabs: 'Projects', list: ['a', 'b'] }

    expect(persistReadDocument(persistWriteDocument(values))).toEqual(values)
  })

  // found by the property tests: assigning the key set the object's prototype instead, and the value was lost
  test('keep an attribute or a property named __proto__ as an ordinary key', () => {
    // stored text, since an object literal's `__proto__` sets the prototype too
    const stored = `{"state":{"values":{"__proto__":null,"nested":{"__proto__":{"a":1}}}},"version":${persistDocumentVersion}}`
    const read = persistReadDocument(stored)

    expect(Object.keys(read)).toEqual(['__proto__', 'nested'])
    expect(persistWriteDocument(read)).toBe(stored)
  })

  test('read missing, malformed, or non-document data as empty', () => {
    expect(persistReadDocument(null)).toEqual({})
    expect(persistReadDocument('{not json')).toEqual({})
    expect(persistReadDocument('[1, 2]')).toEqual({})
    expect(persistReadDocument('"text"')).toEqual({})
    expect(persistReadDocument('{"autocomplete":"Orange"}')).toEqual({})
  })

  test('read a document without a version as version 0', () => {
    expect(persistReadDocument('{"state":{"values":{"autocomplete":"Orange"}}}')).toEqual({ autocomplete: 'Orange' })
    expect(persistIsNewerDocument('{"state":{"values":{}}}')).toBe(false)
  })

  test("leave a newer release's document unread, and tell it apart", () => {
    const newer = JSON.stringify({ state: { values: { autocomplete: 'Orange' } }, version: persistDocumentVersion + 1 })
    expect(persistReadDocument(newer)).toEqual({})
    expect(persistIsNewerDocument(newer)).toBe(true)
    expect(persistIsNewerDocument(persistWriteDocument({ autocomplete: 'Orange' }))).toBe(false)
    expect(persistIsNewerDocument(null)).toBe(false)
    expect(persistIsNewerDocument('{not json')).toBe(false)
  })

  test('upgrade values one version at a time, and give up on a missing step', () => {
    const migrations: PersistDocumentMigration[] = [
      (values) => ({ ...values, name: values.title }),
      (values) => Object.fromEntries(Object.entries(values).filter(([key]) => key !== 'title')),
    ]
    expect(persistDocumentMigrate({ title: 'Stand-up' }, 0, 2, migrations)).toEqual({ name: 'Stand-up' })
    expect(persistDocumentMigrate({ title: 'Stand-up' }, 1, 2, migrations)).toEqual({})
    expect(persistDocumentMigrate({ title: 'Stand-up' }, 0, 3, migrations)).toBeUndefined()
    expect(persistDocumentMigrate({ title: 'Stand-up' }, persistDocumentVersion)).toEqual({ title: 'Stand-up' })
  })
})

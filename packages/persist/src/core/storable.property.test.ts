import { describe, expect, test } from 'bun:test'
import fc from 'fast-check'
import {
  persistDocumentMigrate,
  persistReadDocument,
  persistWriteDocument,
  type PersistDocumentMigration,
  type PersistValue,
  type PersistValues,
} from './document'
import { persistDecodeValue, persistEncodeValue, persistIsStorable, type PersistStorable, type PersistStorableValues } from './storable'

// Properties over generated values, beside the chosen examples in `storable.test.ts`: the conversion is the contract
// every stored document depends on, so it is checked for every shape fast-check can build, not only the ones thought of.

/** Every leaf the contract stores, including the numbers and dates JSON cannot hold. */
const leaf: fc.Arbitrary<PersistStorable> = fc.oneof(
  fc.constant(null),
  fc.constant(undefined),
  fc.boolean(),
  fc.double(),
  fc.string(),
  fc.bigInt(),
  fc.date({ noInvalidDate: false }),
  fc.constantFrom(/stand-?up/giu, /^$/, /[a-z]+\d*/m, /\//),
  fc.webUrl().map((href) => new URL(href)),
  fc.uint8Array().map((bytes) => bytes.buffer),
  fc.uint8Array(),
  fc.float32Array(),
  fc.float64Array(),
  fc.int32Array(),
  fc.bigInt64Array(),
)

/** Storable values nested in every container the contract stores, with keys that include the tag's own name. */
const { storable } = fc.letrec<{ storable: PersistStorable }>((tie) => ({
  storable: fc.oneof(
    { depthSize: 'small', withCrossShrink: true },
    leaf,
    fc.array(tie('storable'), { maxLength: 4 }),
    fc.dictionary(fc.oneof(fc.string(), fc.constant('$persist'), fc.constant('value')), tie('storable'), { maxKeys: 4 }),
    fc.array(fc.tuple(tie('storable'), tie('storable')), { maxLength: 3 }).map((entries) => new Map(entries)),
    fc.array(tie('storable'), { maxLength: 3 }).map((items) => new Set(items)),
  ),
}))

/**
 * Writes a value as storage holds it and reads it back, through JSON text.
 *
 * @param value - Value to store.
 */
// `JSON.parse` is typed `any` only because of its reviver option; without one it always returns JSON data
const roundTrip = (value: PersistStorable) => persistDecodeValue(JSON.parse(JSON.stringify(persistEncodeValue(value))) as PersistValue)

/**
 * The stored form of a value, as text: the encoding tags every type, so two values with the same stored form are the
 * same value, invalid dates and `NaN` included, which `toEqual` cannot compare.
 *
 * @param value - Value to describe.
 */
const storedForm = (value: PersistStorable) => JSON.stringify(persistEncodeValue(value))

/** A class instance, which the contract refuses: its prototype would not survive storage. */
class Point {
  x = 1
}

describe('storable values, for every generated value', () => {
  test('are storable, and come back with the same stored form', () => {
    fc.assert(
      fc.property(storable, (value) => {
        expect(persistIsStorable(value)).toBe(true)
        expect(storedForm(roundTrip(value))).toBe(storedForm(value))
      }),
    )
  })

  test('read back from a document as they were written', () => {
    fc.assert(
      fc.property(fc.dictionary(fc.string(), storable, { maxKeys: 5 }), (values: PersistStorableValues) => {
        const read = persistReadDocument(persistWriteDocument(values))
        const written = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined))
        expect(Object.keys(read).sort()).toEqual(Object.keys(written).sort())
        for (const [attr, value] of Object.entries(written)) expect(storedForm(read[attr])).toBe(storedForm(value))
      }),
    )
  })

  test('are refused once they hold a function, a symbol, a class instance or themselves', () => {
    const refused = fc.oneof(
      fc.constant(() => undefined),
      fc.constant(Symbol('x')),
      fc.constant(new Point()),
    )
    fc.assert(
      fc.property(refused, fc.constantFrom('array', 'object', 'map', 'set'), (bad, container) => {
        const value =
          container === 'array' ? [bad] : container === 'object' ? { bad } : container === 'map' ? new Map([['bad', bad]]) : new Set([bad])
        expect(persistIsStorable(value)).toBe(false)
      }),
    )
    // the types allow a value to hold itself; only the runtime check can refuse it
    const cycleArray: PersistStorable[] = []
    cycleArray.push([cycleArray])
    const cycleObject: { [key: string]: PersistStorable } = {}
    cycleObject.self = { inner: cycleObject }
    expect(persistIsStorable(cycleArray)).toBe(false)
    expect(persistIsStorable(cycleObject)).toBe(false)
  })
})

describe('document migrations, for every generated version', () => {
  test('bring a document from any earlier version to the target, one step each', () => {
    // each step records that it ran, so the steps taken are visible in the result
    const migrations: PersistDocumentMigration[] = Array.from({ length: 6 }, (_, version) => (values) => ({ ...values, [`step${version}`]: version }))
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 6 }), fc.integer({ min: 0, max: 6 }), (from, to) => {
        const upgraded: PersistValues | undefined = persistDocumentMigrate({}, Math.min(from, to), Math.max(from, to), migrations)
        const steps = Object.keys(upgraded ?? {}).sort()
        expect(steps).toEqual(
          Array.from({ length: Math.max(from, to) - Math.min(from, to) }, (_, index) => `step${Math.min(from, to) + index}`).sort(),
        )
      }),
    )
  })
})

import { describe, expect, test } from 'bun:test'
import { persistDecodeValue, persistEncodeValue, persistIsStorable, type PersistStorable, type PersistStorableCompatible } from './storable'
import { persistReadDocument, persistWriteDocument, type PersistValue } from './document'

/**
 * Writes a value as a layer stores it and reads it back, through JSON text as storage holds it.
 *
 * @param value - Value to store.
 */
// `JSON.parse` is typed `any` only because of its reviver option; without one it always returns JSON data
const roundTrip = (value: PersistStorable) => persistDecodeValue(JSON.parse(JSON.stringify(persistEncodeValue(value))) as PersistValue)

describe('storable values', () => {
  test('come back as the built-ins they were', () => {
    const when = new Date('2026-11-04T09:30:00.000Z')
    const value = {
      when,
      pattern: /stand-?up/giu,
      link: new URL('https://example.com/a?b=1#c'),
      big: 12345678901234567890n,
      numbers: [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0, 1.5],
      holes: [undefined, null, 'x'],
      tags: new Set(['a', 'b']),
      byId: new Map<PersistStorable, PersistStorable>([
        ['one', { when }],
        [2, new Set([3n])],
      ]),
      bytes: new Uint8Array([1, 2, 255]),
      floats: new Float64Array([0.5, -2]),
      bigs: new BigInt64Array([-1n, 2n]),
      buffer: new Uint16Array([513]).buffer,
    }

    expect(roundTrip(value)).toEqual(value)
    const back = roundTrip(value) as typeof value
    expect(back.when).toBeInstanceOf(Date)
    expect(back.when.getTime()).toBe(when.getTime())
    expect(back.pattern.flags).toBe('giu')
    expect(Object.is(back.numbers[3], -0)).toBe(true)
    expect(back.byId.get('one')).toEqual({ when })
    expect(back.bytes).toBeInstanceOf(Uint8Array)
    expect(new Uint16Array(back.buffer)[0]).toBe(513)
  })

  // toEqual finds an invalid date unequal to another, and NaN in a typed array unequal to NaN, so these are read directly
  test('keep invalid dates and NaN inside typed arrays', () => {
    const back = roundTrip({ invalid: new Date(Number.NaN), floats: new Float32Array([Number.NaN]) }) as { invalid: Date; floats: Float32Array }

    expect(back.invalid).toBeInstanceOf(Date)
    expect(Number.isNaN(back.invalid.getTime())).toBe(true)
    expect(back.floats).toBeInstanceOf(Float32Array)
    expect(Number.isNaN(back.floats[0])).toBe(true)
  })

  test('leave JSON data as it is, so documents written before tags read the same', () => {
    const value = { title: 'Stand-up', when: '2026-11-04T09:30:00.000Z', list: [1, 'a', null, true], nested: { deep: {} } }

    expect(persistEncodeValue(value)).toEqual(value)
    expect(persistDecodeValue(value)).toEqual(value)
  })

  test('keep an object with its own $persist property as written', () => {
    const value = { $persist: 'Date', value: 'not a date' }

    expect(roundTrip(value)).toEqual(value)
  })

  test('read unknown or malformed tags as plain objects', () => {
    expect(persistDecodeValue({ $persist: 'Temporal', value: 'x' })).toEqual({ $persist: 'Temporal', value: 'x' })
    expect(persistDecodeValue({ $persist: 'Map', value: [['only key']] })).toEqual({ $persist: 'Map', value: [['only key']] })
    expect(persistDecodeValue({ $persist: 'bigint', value: '1.5' })).toEqual({ $persist: 'bigint', value: '1.5' })
  })

  test('drop object properties set to undefined, as JSON does', () => {
    expect(roundTrip({ a: 1, b: undefined })).toEqual({ a: 1 })
  })

  test('are told apart from values no layer can store', () => {
    const cyclic: Record<string, PersistStorable> = {}
    cyclic.self = cyclic
    const shared = { a: 1 }

    expect(persistIsStorable({ when: new Date(), ids: new Set([1n]), shared: [shared, shared] })).toBe(true)
    expect(persistIsStorable(cyclic)).toBe(false)
    expect(persistIsStorable({ run: () => 1 })).toBe(false)
    expect(persistIsStorable(new Map([['s', Symbol('s')]]))).toBe(false)
    expect(persistIsStorable(new (class Point {})())).toBe(false)
    expect(persistIsStorable(new DataView(new ArrayBuffer(1)))).toBe(false)
  })

  test('go through the shared document', () => {
    const values = { calendar: { one: { title: 'Stand-up', when: new Date('2026-11-04T09:30:00.000Z') } }, gone: undefined }
    const text = persistWriteDocument(values)

    expect(JSON.parse(text)).toEqual({
      state: { values: { calendar: { one: { title: 'Stand-up', when: { $persist: 'Date', value: '2026-11-04T09:30:00.000Z' } } } } },
      version: 0,
    })
    expect(persistReadDocument(text)).toEqual({ calendar: values.calendar })
  })
})

/**
 * Accepts only values whose type a layer stores, as `Persist.Root` does.
 *
 * @param value - Value whose type is checked.
 */
const accepts = <T extends PersistStorableCompatible<T>>(value: T) => value

interface CalendarItem {
  title: string
  when: Date
  location?: string
}

describe('storable types', () => {
  test('accept built-ins at any depth, interfaces included, and refuse functions and symbols', () => {
    accepts<Record<string, CalendarItem>>({})
    accepts(new Date())
    accepts(new Map<string, CalendarItem>())
    accepts<ReadonlySet<bigint>>(new Set())
    accepts<Date | null>(null)
    accepts({ list: [new Date(), undefined, Number.NaN], pattern: /x/, link: new URL('https://example.com'), bytes: new Uint8Array(1) })
    // @ts-expect-error functions are not stored
    accepts({ run: () => 1 })
    // @ts-expect-error nor inside a map
    accepts(new Map<string, () => void>())
    // @ts-expect-error nor symbols
    accepts(new Set<symbol>())
    // @ts-expect-error nor inside a map's values
    accepts<Map<string, { run: () => void }>>(new Map())
    expect(true).toBe(true)
  })
})

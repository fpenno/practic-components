import type { PersistValue } from './document'

/** Typed arrays a layer stores, by the name their stored form is tagged with. */
export const persistNumberArrays = {
  Int8Array,
  Uint8Array,
  Uint8ClampedArray,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
  Float32Array,
  Float64Array,
}
/** The 64-bit typed arrays a layer stores, whose items are `bigint`s, by the name their stored form is tagged with. */
export const persistBigIntArrays = { BigInt64Array, BigUint64Array }

/** The tag of a stored typed array holding numbers, such as `Float32Array`. */
export type PersistNumberArrayName = keyof typeof persistNumberArrays
/** The tag of a stored typed array holding `bigint`s. */
export type PersistBigIntArrayName = keyof typeof persistBigIntArrays

/** Every typed array a layer stores. */
export type PersistTypedArray = InstanceType<
  (typeof persistNumberArrays)[PersistNumberArrayName] | (typeof persistBigIntArrays)[PersistBigIntArrayName]
>

/** Values a layer stores whole, with no properties of their own to check. */
export type PersistStorableLeaf = null | boolean | number | string | bigint | undefined | Date | RegExp | URL | ArrayBuffer | PersistTypedArray

/**
 * A value a persistence layer stores and gives back as it was: JSON data, and the JavaScript built-ins JSON cannot hold
 * (`undefined`, `bigint`, `NaN`, `Infinity`, `-0`, `Date`, `RegExp`, `URL`, `Map`, `Set`, `ArrayBuffer` and typed
 * arrays), nested in any combination. Layers convert them to {@link PersistValue} when writing, with
 * {@link persistEncodeValue}, and back when reading, with {@link persistDecodeValue}.
 */
export type PersistStorable =
  PersistStorableLeaf | PersistStorable[] | Map<PersistStorable, PersistStorable> | Set<PersistStorable> | { [key: string]: PersistStorable }

/** Every value one storage key holds, by attribute, as the app reads and writes them. */
export type PersistStorableValues = Record<string, PersistStorable | undefined>

/**
 * Narrows one property, array item, or `Map` or `Set` entry to values a layer stores, rejecting functions and
 * symbols. Maps and sets keep their own type, with their entries narrowed. Values already typed as
 * {@link PersistStorable} (JSON's `PersistValue` among them) are accepted as-is, which also stops recursion through
 * those recursive types.
 */
export type PersistStorableItem<T> = T extends PersistStorableLeaf | PersistStorable
  ? T
  : T extends ((...args: never[]) => void) | symbol
    ? never
    : T extends Map<infer K, infer V>
      ? Map<PersistStorableItem<K>, PersistStorableItem<V>>
      : T extends ReadonlyMap<infer K, infer V>
        ? ReadonlyMap<PersistStorableItem<K>, PersistStorableItem<V>>
        : T extends Set<infer V>
          ? Set<PersistStorableItem<V>>
          : T extends ReadonlySet<infer V>
            ? ReadonlySet<PersistStorableItem<V>>
            : PersistStorableCompatible<T>

/**
 * Accepts types whose values a layer stores ({@link PersistStorable}), checked property by property so interfaces
 * without index signatures qualify. A mapped type (rather than a conditional one) lets it constrain its own type
 * parameter, as in `T extends PersistStorableCompatible<T>`. Built-ins and maps or sets map onto their checked form
 * member by member, so `Date` or `Map<string, Event>` qualify as the whole value too.
 */
export type PersistStorableCompatible<T> = {
  [K in keyof T]: T extends PersistStorableLeaf | ReadonlyMap<unknown, unknown> | ReadonlySet<unknown>
    ? K extends keyof PersistStorableItem<T>
      ? PersistStorableItem<T>[K]
      : never
    : PersistStorableItem<T[K]>
}

/** Property that tags the stored form of a value JSON cannot hold. */
const tag = '$persist'

/**
 * Names the tags of stored values, so writing and reading agree on them. `Object` wraps a plain object that has a
 * `$persist` property of its own, so reading never mistakes it for a tag.
 */
type PersistTag =
  | 'undefined'
  | 'number'
  | 'bigint'
  | 'Date'
  | 'RegExp'
  | 'URL'
  | 'Map'
  | 'Set'
  | 'ArrayBuffer'
  | 'Object'
  | PersistNumberArrayName
  | PersistBigIntArrayName

/**
 * Writes the stored form of a value JSON cannot hold.
 *
 * @param name - Tag naming the type.
 * @param value - JSON form of the value, when the type needs one.
 */
const tagged = (name: PersistTag, value?: PersistValue): PersistValue => (value === undefined ? { [tag]: name } : { [tag]: name, value })

/**
 * Narrows a value to an object a layer stores property by property: one made by an object literal, `Object.create(null)`
 * or `JSON.parse`, not a class instance.
 *
 * @param value - Value to check.
 */
const isPlainObject = (value: object): value is Record<string, PersistStorable> => [Object.prototype, null].includes(Reflect.getPrototypeOf(value))

/**
 * Narrows a name to one of a record's own keys.
 *
 * @param names - Record whose keys are the accepted names.
 * @param name - Name to check.
 */
const isNameIn = <R extends object>(names: R, name: string): name is Extract<keyof R, string> => Object.hasOwn(names, name)

/**
 * Names the built-in type of a value, such as `Uint8Array`, which subclasses (Node's `Buffer`) share.
 *
 * @param value - Value to name.
 */
const builtinName = (value: object) => Object.prototype.toString.call(value).slice(8, -1)

/**
 * Names the typed array a value is, if it is one this contract stores.
 *
 * @param value - Value to name.
 */
const typedArrayName = (value: object) => {
  const name = ArrayBuffer.isView(value) ? builtinName(value) : ''
  return isNameIn(persistNumberArrays, name) || isNameIn(persistBigIntArrays, name) ? name : undefined
}

/**
 * Narrows a value to a typed array this contract stores.
 *
 * @param value - Value to check.
 */
const isTypedArray = (value: object): value is PersistTypedArray => typedArrayName(value) !== undefined

/**
 * Proves at runtime that a value is one a layer stores ({@link PersistStorable}) before it enters a store. Shared
 * references are allowed and come back as copies, but a value that contains itself is refused, since it has no
 * finite stored form.
 *
 * @param value - Value about to be stored.
 * @param ancestors - Objects that contain the value, to find cycles; callers leave it out.
 */
export const persistIsStorable = <T>(value: T, ancestors: object[] = []): value is T & PersistStorable => {
  if (value === null || value === undefined) return true
  if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string' || typeof value === 'bigint') return true
  if (typeof value !== 'object') return false
  if (value instanceof Date || value instanceof RegExp || value instanceof URL || value instanceof ArrayBuffer || isTypedArray(value)) return true
  if (ancestors.includes(value)) return false

  const inside = [...ancestors, value]
  if (value instanceof Map) return [...value].every(([key, item]) => persistIsStorable(key, inside) && persistIsStorable(item, inside))
  if (value instanceof Set) return [...value].every((item) => persistIsStorable(item, inside))
  if (!Array.isArray(value) && !isPlainObject(value)) return false
  return Object.values(value).every((item) => persistIsStorable(item, inside))
}

/**
 * Explains why a layer refused a value, so every layer says the same.
 *
 * @param attr - Attribute the value was set for.
 */
export const persistRefusal = (attr: string) =>
  `Value for "${attr}" cannot be persisted: only JSON data and the built-ins Date, RegExp, URL, Map, Set, bigint, undefined, ArrayBuffer and typed arrays are stored, without functions, symbols, class instances or cycles.`

/**
 * Converts a value to JSON data a layer writes, tagging what JSON cannot hold, such as `{ "$persist": "Date",
 * "value": "2026-11-04T09:30:00.000Z" }`. JSON data without `$persist` properties is written unchanged, so documents
 * written before tags existed read the same. As in JSON, object properties set to `undefined` are left out.
 *
 * @param value - Value to write, proved with {@link persistIsStorable}.
 */
export const persistEncodeValue = (value: PersistStorable): PersistValue => {
  if (value === undefined) return tagged('undefined')
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value
  if (typeof value === 'number')
    return Number.isFinite(value) && !Object.is(value, -0) ? value : tagged('number', Object.is(value, -0) ? '-0' : String(value))
  if (typeof value === 'bigint') return tagged('bigint', String(value))
  if (value instanceof Date) return tagged('Date', Number.isNaN(value.getTime()) ? null : value.toISOString())
  if (value instanceof RegExp) return tagged('RegExp', { source: value.source, flags: value.flags })
  if (value instanceof URL) return tagged('URL', value.href)
  if (value instanceof ArrayBuffer) return tagged('ArrayBuffer', [...new Uint8Array(value)])
  if (value instanceof Map)
    return tagged(
      'Map',
      [...value].map(([key, item]) => [persistEncodeValue(key), persistEncodeValue(item)]),
    )
  if (value instanceof Set) return tagged('Set', [...value].map(persistEncodeValue))
  if (Array.isArray(value)) return value.map(persistEncodeValue)
  if (isTypedArray(value)) {
    const name = typedArrayName(value)
    if (name) return tagged(name, [...value].map(persistEncodeValue))
  }

  // from entries, so a property named `__proto__` is written like any other instead of replacing the prototype
  const entries: Record<string, PersistValue> = Object.fromEntries(
    Object.entries(value).flatMap(([key, item]) => (item === undefined ? [] : [[key, persistEncodeValue(item)] as const])),
  )
  return tag in entries ? tagged('Object', entries) : entries
}

/**
 * Narrows JSON data to an object record.
 *
 * @param value - JSON data to check.
 */
const isJsonRecord = (value: PersistValue | undefined): value is { [key: string]: PersistValue | undefined } =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Narrows a stored `Map` entry to its key and value pair.
 *
 * @param entry - One item of a stored `Map`.
 */
const isEntry = (entry: PersistValue): entry is [PersistValue, PersistValue] => Array.isArray(entry) && entry.length === 2

/**
 * Reads the stored form of a tagged value.
 *
 * @param name - The tag.
 * @param value - The JSON form written with it.
 * @returns The value in a wrapper, since it may be `undefined` itself; nothing when the tag is unknown or its form is
 *   not one {@link persistEncodeValue} writes, so the object is read as written.
 */
const decodeTagged = (name: PersistValue | undefined, value: PersistValue | undefined): { value: PersistStorable } | undefined => {
  const numbers = Array.isArray(value) && value.every((item) => typeof item === 'number') ? value : undefined
  const decodedItems = Array.isArray(value) ? value.map(persistDecodeValue) : undefined

  switch (name) {
    case 'undefined':
      return { value: undefined }
    case 'number':
      return typeof value === 'string' ? { value: Number(value) } : undefined
    case 'bigint':
      return typeof value === 'string' && /^-?\d+$/.test(value) ? { value: BigInt(value) } : undefined
    case 'Date':
      return typeof value === 'string' || value === null ? { value: new Date(value ?? Number.NaN) } : undefined
    case 'RegExp':
      return isJsonRecord(value) && typeof value.source === 'string' && typeof value.flags === 'string'
        ? { value: new RegExp(value.source, value.flags) }
        : undefined
    case 'URL':
      return typeof value === 'string' && URL.canParse(value) ? { value: new URL(value) } : undefined
    case 'ArrayBuffer':
      return numbers ? { value: Uint8Array.from(numbers).buffer } : undefined
    case 'Set':
      return decodedItems ? { value: new Set(decodedItems) } : undefined
    case 'Map':
      return Array.isArray(value) && value.every(isEntry)
        ? { value: new Map(value.map(([key, item]) => [persistDecodeValue(key), persistDecodeValue(item)])) }
        : undefined
    case 'Object':
      return isJsonRecord(value) ? { value: decodeEntries(value) } : undefined
  }

  if (typeof name !== 'string' || !decodedItems) return undefined
  if (isNameIn(persistNumberArrays, name) && decodedItems.every((item) => typeof item === 'number'))
    return { value: persistNumberArrays[name].from(decodedItems) }
  if (isNameIn(persistBigIntArrays, name) && decodedItems.every((item) => typeof item === 'bigint'))
    return { value: persistBigIntArrays[name].from(decodedItems) }
  return undefined
}

/**
 * Reads every property of a stored object.
 *
 * @param value - The stored object.
 */
const decodeEntries = (value: { [key: string]: PersistValue | undefined }) => {
  // from entries, so a property named `__proto__` is read back as one instead of replacing the prototype
  return Object.fromEntries(Object.entries(value).flatMap(([key, item]) => (item === undefined ? [] : [[key, persistDecodeValue(item)] as const])))
}

/**
 * Converts JSON data a layer read back to the value written with {@link persistEncodeValue}. Objects with an unknown
 * `$persist` tag, or a malformed one, are read as plain objects.
 *
 * @param value - Stored JSON data.
 */
export const persistDecodeValue = (value: PersistValue): PersistStorable => {
  if (Array.isArray(value)) return value.map(persistDecodeValue)
  if (!isJsonRecord(value)) return value
  if (tag in value) {
    const decoded = decodeTagged(value[tag], value.value)
    if (decoded) return decoded.value
  }
  return decodeEntries(value)
}

import type { PersistFormat } from './format'
import { persistDecodeValue, persistEncodeValue, type PersistStorable, type PersistStorableValues } from './storable'

/** A value JSON storage round-trips. */
export type PersistValue = null | boolean | number | string | PersistValue[] | { [key: string]: PersistValue | undefined }

/**
 * Narrows one property or array item to values JSON storage round-trips, rejecting functions, symbols, and bigints.
 * Values already typed as {@link PersistValue} are accepted as-is, which also stops recursion through that recursive type.
 */
export type PersistCompatibleItem<T> = T extends PersistValue | undefined
  ? T
  : T extends ((...args: never[]) => void) | bigint | symbol
    ? never
    : PersistCompatible<T>

/**
 * Accepts types whose values JSON storage round-trips, checked property by property so interfaces without index
 * signatures (which {@link PersistValue} rejects) qualify. A mapped type (rather than a conditional one) lets it
 * constrain its own type parameter, as in `T extends PersistCompatible<T>`; arrays and primitives map onto themselves.
 * Persisted state accepts more, such as dates and maps: see `PersistStorableCompatible`.
 */
export type PersistCompatible<T> = { [K in keyof T]: PersistCompatibleItem<T[K]> }

/** Every value stored under one storage key, by attribute. */
export type PersistValues = Record<string, PersistValue | undefined>

/**
 * How every persistence layer stores the values of one storage key, so any layer reads what another wrote and swapping
 * layers keeps the data. It is the envelope zustand's `persist` middleware writes (which `@practic/persist`'s `persistLayer` uses),
 * around a `values` record, each value in the JSON form {@link persistEncodeValue} writes.
 */
export type PersistDocument = { state: { values: PersistValues }; version: number }

/** Version written in every {@link PersistDocument}. */
export const persistDocumentVersion = 0

/**
 * Upgrades the stored `values` of a document from one version of this contract to the next, so data stored before a
 * change of format keeps loading after it.
 */
export type PersistDocumentMigration = (values: PersistValues) => PersistValues

/**
 * Every migration, by the version it upgrades from: the first turns a version 0 document into version 1, and so on.
 * Empty while every document is version 0; a change of format raises {@link persistDocumentVersion} and adds its step.
 */
export const persistDocumentMigrations: readonly PersistDocumentMigration[] = []

/**
 * Brings stored values from the version they were written at up to another, one migration at a time.
 *
 * @param values - The document's stored `values`.
 * @param from - The version they were written at.
 * @param to - The version to reach; this contract's own by default.
 * @param migrations - The steps, by the version each upgrades from.
 * @returns The upgraded values, or nothing when a step is missing.
 */
export const persistDocumentMigrate = (
  values: PersistValues,
  from: number,
  to = persistDocumentVersion,
  migrations: readonly PersistDocumentMigration[] = persistDocumentMigrations,
): PersistValues | undefined => {
  let upgraded = values
  for (let version = from; version < to; version++) {
    const migrate = migrations[version]
    if (!migrate) return undefined
    upgraded = migrate(upgraded)
  }
  return upgraded
}

/**
 * Parses stored JSON text as a {@link PersistDocument}, telling apart what is missing, what is not a document, and the
 * version it was written at (0 for documents written before versions were checked).
 *
 * @param text - Stored JSON text, or `null` when nothing is stored.
 */
const parseDocument = (text: string | null): { values: PersistValues; version: number } | undefined => {
  if (!text) return undefined

  let data: PersistValue
  try {
    // `JSON.parse` is typed `any` only because of its reviver option; without one it always returns JSON data
    data = JSON.parse(text) as PersistValue
  } catch {
    return undefined
  }

  if (!isRecord(data)) return undefined
  const state = data.state
  if (!isRecord(state) || !isRecord(state.values)) return undefined
  return { values: state.values, version: typeof data.version === 'number' ? data.version : 0 }
}

/**
 * Whether stored text holds a document a later version of this contract wrote. This one cannot read it, and must not
 * write over it: a page left open on an older release would otherwise replace the newer data with its own.
 *
 * @param text - Stored JSON text, or `null` when nothing is stored.
 */
export const persistIsNewerDocument = (text: string | null) => {
  const document = parseDocument(text)
  return document !== undefined && document.version > persistDocumentVersion
}

const warnedKeys = new Set<string>()

/**
 * Says once per key that a newer release stored it, so this page keeps its changes in memory and leaves it alone: what
 * every layer does when {@link persistIsNewerDocument} holds.
 *
 * @param key - Storage key holding the newer document.
 */
export const persistWarnNewerDocument = (key: string) => {
  if (warnedKeys.has(key)) return
  warnedKeys.add(key)
  console.warn(
    `"${key}" was stored by a newer release of @practic/persist. This page keeps its changes in memory and leaves it as it is; reload to get the newer release.`,
  )
}

/**
 * Reads the values from stored JSON text holding a {@link PersistDocument}, converted back to what was written, so a
 * stored `Date` comes back a `Date`. A document from an earlier version of the contract is upgraded first.
 *
 * @param text - Stored JSON text, or `null` when nothing is stored.
 * @returns The stored values; empty when the text is missing, malformed, not a document, or written by a newer version
 *   (see {@link persistIsNewerDocument}).
 */
export const persistReadDocument = (text: string | null): PersistStorableValues => {
  const document = parseDocument(text)
  if (!document || document.version > persistDocumentVersion) return {}
  const upgraded = persistDocumentMigrate(document.values, document.version)
  if (!upgraded) return {}

  // built from entries, which defines each attribute as the object's own, so one named `__proto__` is kept instead of
  // replacing the object's prototype
  return Object.fromEntries(
    Object.entries(upgraded).flatMap(([attr, value]) => (value === undefined ? [] : [[attr, persistDecodeValue(value)] as const])),
  )
}

/**
 * Writes values as a {@link PersistDocument}, converting what JSON cannot hold with {@link persistEncodeValue}.
 *
 * @param values - Every value stored under the key.
 * @returns The JSON text to store.
 */
export const persistWriteDocument = (values: PersistStorableValues) => {
  // from entries, so an attribute named `__proto__` is stored like any other
  const encoded: PersistValues = Object.fromEntries(
    Object.entries(values).flatMap(([attr, value]) => (value === undefined ? [] : [[attr, persistEncodeValue(value)] as const])),
  )
  const document: PersistDocument = { state: { values: encoded }, version: persistDocumentVersion }
  return JSON.stringify(document)
}

/**
 * Narrows JSON data to an object record, the shape of a stored document and of its `values`.
 *
 * @param value - JSON data to check.
 */
const isRecord = (value: PersistValue | undefined): value is PersistValues => typeof value === 'object' && value !== null && !Array.isArray(value)

export type PersistKeys = {
  /** Optional storage key used only when `data-attr` is present. */
  'data-key'?: string
  /** Attribute that enables persistence and identifies the stored value. */
  'data-attr'?: string
}

/**
 * Where a value lives: a storage key (the default key when omitted) and an attribute within it. Without an attribute,
 * the value is kept in memory and never read from or written to storage.
 */
export type PersistLocation<T> = {
  key?: string
  attr?: string
  initialValue: T
  /** How the value is stored and read back across releases (`persistFormat`); without one, it is read as stored. */
  format?: PersistFormat<T>
}

/**
 * Every value one storage key holds, as a layer keeps it: read, written and watched alike by components and by plain
 * functions outside React.
 */
export type PersistKeyStore = {
  /** Every value under the key; the same object until one changes, so components can compare snapshots. */
  getValues: () => PersistStorableValues
  /** Stores one value, proved storable, and notifies the subscribers. */
  setValue: (attr: string, value: PersistStorable) => void
  /** Calls the listener after every change; returns the function that stops it. */
  subscribe: (listener: () => void) => () => void
  /** Resolves once stored values have loaded: at once for synchronous storage such as `localStorage`. */
  ready: () => Promise<void>
}

/**
 * A persistence layer components store their state through, chosen with `persistRegisterLayer`: `@practic/bui`'s
 * components store through it. `@practic/persist`'s `persistLayer` implements one; other packages can implement their
 * own, and `persistCreateStorageLayer` is the built-in fallback.
 */
export type PersistLayer = {
  /** Returns the store of a storage key, the same one each time for the same key. */
  getStore: (key: string) => PersistKeyStore
}

/**
 * What a persisted value's setter takes: the next value, or an updater given the current one. It is the shape of
 * React's `SetStateAction`, written out because this contract imports nothing; `@practic/persist`'s hooks hand React's
 * actions to it, so a React release that changed the shape would fail their type check.
 */
export type PersistSetAction<T> = T | ((current: T) => T)

/**
 * Resolves a setter's action, as React's `useState` setter does, so persisted state behaves like React state.
 *
 * @param action - Replacement value or updater function supplied to the setter.
 * @param currentValue - Current persisted value passed to updater functions.
 * @returns The next value that should be stored.
 */
export const persistResolveStateAction = <T>(action: PersistSetAction<T>, currentValue: T): T =>
  typeof action === 'function' ? (action as (current: T) => T)(currentValue) : action

/**
 * Proves at runtime that a value is plain JSON data before it enters a store, which holds every attribute's value as
 * {@link PersistValue}.
 *
 * @param value - Value about to be stored.
 * @returns Whether the value consists only of plain objects, arrays, and JSON primitives.
 */
export const persistIsValue = <T>(value: T): value is T & PersistValue => {
  if (value === null || typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') return true
  if (typeof value !== 'object') return false

  const isArray = Array.isArray(value)
  if (!isArray && Object.getPrototypeOf(value) !== Object.prototype) return false

  for (const key in value) {
    const item = value[key]
    // objects may hold undefined properties (JSON drops them), but arrays may not
    if (item === undefined ? isArray : !persistIsValue(item)) return false
  }

  return true
}

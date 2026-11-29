import type { PersistStorable } from './storable'

/** The property that marks a value stored with a format, holding the format's version. */
const formatTag = '$persistFormat'

/**
 * How one persisted value is stored, so stored data outlives the code that wrote it: the version this release writes,
 * and how a stored value of any version up to it becomes the value this release shows. Build it with
 * {@link persistFormat}.
 */
export type PersistFormat<T> = {
  /** The format this release writes, from 1. A value stored before it had a format reads as version 0. */
  version: number
  /**
   * Turns a stored value into this release's value, upgrading one of an earlier version.
   *
   * @param stored - The value as stored, without its version.
   * @param version - Its version, 0 for one stored before it had a format.
   * @returns The value to show, or nothing for one it cannot read, which then reads as the initial value.
   */
  read: (stored: PersistStorable, version: number) => T | undefined
  /**
   * Reads a value as storage holds it, with its version or without one, the same object for the same stored one, as
   * React's `useSyncExternalStore` needs; nothing for one `read` refuses or a newer release wrote.
   */
  decode: (stored: PersistStorable) => T | undefined
  /** The value as storage holds it: with this release's version. */
  encode: (value: PersistStorable) => PersistStorable
}

/**
 * Narrows a stored value to one written with a format.
 *
 * @param stored - The stored value.
 */
const isFormatted = (stored: PersistStorable): stored is { [formatTag]: number; value: PersistStorable } =>
  typeof stored === 'object' &&
  stored !== null &&
  Object.getPrototypeOf(stored) === Object.prototype &&
  formatTag in stored &&
  'value' in stored &&
  typeof stored[formatTag] === 'number'

/**
 * Declares how a persisted value is stored: its version, and how a stored value of any version up to it is read,
 * upgraded when it is older. Pass it as a persisted value's `format`: the value is then stored with its version, read
 * through `read`, and shown as its initial value when it cannot be read or a newer release wrote it (said once in the
 * console), so a page never shows data it misreads. A value stored before it had a format reads as version 0.
 *
 * @param definition - The version this release writes, and how a stored value of each version is read.
 */
export function persistFormat<T>({ version, read }: Pick<PersistFormat<T>, 'version' | 'read'>): PersistFormat<T> {
  if (!Number.isInteger(version) || version < 1) throw new Error(`A persist format's version is a whole number from 1, not ${version}`)
  // the value read from each stored object, so the same stored object reads as the same value
  const readObjects = new WeakMap<object, T | undefined>()
  let warnedNewer = false

  /**
   * Reads a stored value, without the cache.
   *
   * @param stored - The value as storage holds it.
   */
  const decodeOnce = (stored: PersistStorable) => {
    const [storedVersion, value] = isFormatted(stored) ? [stored[formatTag], stored.value] : [0, stored]
    if (storedVersion > version) {
      if (!warnedNewer) {
        warnedNewer = true
        console.warn(
          `@practic/persist: a value was stored in format ${storedVersion} by a newer release; this page shows its initial value, and replaces the stored one once it changes.`,
        )
      }
      return undefined
    }
    return read(value, storedVersion)
  }

  return {
    version,
    read,
    decode: (stored) => {
      if (typeof stored !== 'object' || stored === null) return decodeOnce(stored)
      if (!readObjects.has(stored)) readObjects.set(stored, decodeOnce(stored))
      return readObjects.get(stored)
    },
    encode: (value) => ({ [formatTag]: version, value }),
  }
}

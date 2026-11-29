import type { Json } from '../lib/json'

/**
 * A value a storage engine keeps: what JSON holds. Engines store data, never meaning; the server checks every record it
 * reads against its zod schema, so domain types never come from unchecked storage.
 */
export type StorageJson = Json

/** One record of a collection. */
export type StorageRecord = { [field: string]: StorageJson }

/** A record with the key it is stored under. */
export type StorageEntry = { key: string; record: StorageRecord }

/**
 * Fields a record must hold, each equal to the value given, as `list` filters and `update` conditions use. Plain values
 * only, so every engine can match them natively, such as a SQL `WHERE` or a DynamoDB condition expression.
 */
export type StorageMatch = { [field: string]: string | number | boolean | null }

/** A page of a list: at most `limit` records, starting after the key `after`. */
export type StoragePage = { limit?: number; after?: string }

/** Why an engine refused a write. */
export type StorageErrorKind = 'exists' | 'missing' | 'conflict'

/** A write an engine refused: the key already exists, it does not exist, or a condition no longer holds. */
export class StorageError extends Error {
  /**
   * @param kind - Why the write was refused.
   * @param collection - Collection written.
   * @param key - Key written.
   */
  constructor(
    readonly kind: StorageErrorKind,
    readonly collection: string,
    readonly key: string,
  ) {
    super(`${collection}/${key}: ${kind === 'exists' ? 'already exists' : kind === 'missing' ? 'does not exist' : 'changed since it was read'}`)
    this.name = 'StorageError'
  }
}

/**
 * Records kept by collection and key, as every storage engine keeps them, whether a JSON file or a database. The
 * operations are the ones a store makes atomic natively, so the server builds its guarantees on them: `create` refuses a
 * key that exists (a passkey is registered once), `update` with a condition refuses a record that changed (a signature
 * counter cannot be replayed), and `delete` returns what it removed (a code or challenge works once).
 */
export interface StorageEngine {
  /** The record under a key, or `undefined`. */
  get: (collection: string, key: string) => Promise<StorageRecord | undefined>
  /**
   * Every record of a collection, or those matching `where`, in key order; with `page`, at most `limit` of them, after
   * the key `after`, so a long list is read a page at a time.
   */
  list: (collection: string, where?: StorageMatch, page?: StoragePage) => Promise<StorageEntry[]>
  /** Stores a new record; throws `StorageError` `exists` when the key is taken. */
  create: (collection: string, key: string, record: StorageRecord) => Promise<void>
  /**
   * Merges fields into a record and returns the result. Throws `StorageError` `missing` when there is no record, and
   * `conflict` when `condition` is given and the record no longer matches it.
   */
  update: (collection: string, key: string, changes: StorageRecord, condition?: StorageMatch) => Promise<StorageRecord>
  /** Removes a record and returns it, or `undefined` when there was none, so only one caller ever receives it. */
  delete: (collection: string, key: string) => Promise<StorageRecord | undefined>
}

/**
 * Whether a record holds every field of a match.
 *
 * @param record - Record tested.
 * @param match - Fields and the values they must equal.
 */
export const storageMatches = (record: StorageRecord, match: StorageMatch) => Object.entries(match).every(([field, value]) => record[field] === value)

/** Fields a record is written from: JSON values, or `undefined` for an optional field that is not set. */
export type StorageFields = { [field: string]: StorageJson | undefined }

/**
 * Turn checked fields into a record an engine stores, leaving out those set to `undefined`, which JSON cannot hold.
 *
 * @param fields - Fields of a record, such as an account its schema produced.
 */
export function storageRecord(fields: StorageFields): StorageRecord {
  const record: StorageRecord = {}
  for (const [field, value] of Object.entries(fields)) if (value !== undefined) record[field] = value
  return record
}

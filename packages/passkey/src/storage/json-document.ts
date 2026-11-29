import { z } from 'zod'
import { schemaJson } from '../lib/json'
import { StorageError, storageMatches, type StorageEngine, type StorageRecord } from './engine'

/** Where a JSON document engine keeps its document: a file, an S3 object, a variable. */
export type StorageJsonDocumentBackend = {
  /** The document's text, or `undefined` when it does not exist yet. */
  read: () => Promise<string | undefined>
  /** Replaces the document's text, ideally atomically, such as by writing a temporary file and renaming it. */
  write: (text: string) => Promise<void>
}

/** The whole store as one JSON document: records by key, by collection. */
type StorageDocument = { version: 1; collections: { [collection: string]: { [key: string]: StorageRecord } } }

// checked whenever it is read, since the document may have been edited by hand
const documentSchema: z.ZodType<StorageDocument> = z.object({
  version: z.literal(1),
  collections: z.record(z.string(), z.record(z.string(), z.record(z.string(), schemaJson))),
})

/**
 * Whether a record carries an `expiresAt` time that has passed. Engines may drop such records; the server never relies
 * on it, and checks expiry itself.
 *
 * @param record - Record tested.
 * @param now - Current time in milliseconds.
 */
const hasExpired = (record: StorageRecord, now: number) => typeof record.expiresAt === 'string' && Date.parse(record.expiresAt) <= now

/**
 * Keep a whole store in one JSON document, read before every operation, so edits made to it directly are seen. Operations
 * run one at a time, which makes `create`, conditional `update` and `delete` atomic within the process; two processes
 * writing the same document can still overwrite each other, which suits a small site served by one process.
 *
 * @param backend - Reads and writes the document's text.
 */
export function storageJsonDocument({ read, write }: StorageJsonDocumentBackend): StorageEngine {
  // every operation waits for the one before it
  let queue: Promise<void> = Promise.resolve()

  /**
   * Run one operation on the current document, writing it back when the operation changed it.
   *
   * @param operation - Reads or changes the document; returns its result, and whether it changed the document.
   */
  const run = <T>(operation: (document: StorageDocument) => { result: T; changed: boolean }) => {
    const done = queue.then(async () => {
      const text = await read()
      const document = text === undefined ? { version: 1 as const, collections: {} } : documentSchema.parse(JSON.parse(text))
      const { result, changed } = operation(document)
      if (changed) {
        const now = Date.now()
        for (const records of Object.values(document.collections)) {
          for (const [key, record] of Object.entries(records)) if (hasExpired(record, now)) delete records[key]
        }
        await write(`${JSON.stringify(document, null, 2)}\n`)
      }
      return result
    })
    // a failed operation rejects its caller, not the operations queued after it
    queue = done.then(
      () => undefined,
      () => undefined,
    )
    return done
  }

  /**
   * The records of a collection, created when missing.
   *
   * @param document - Current document.
   * @param collection - Collection name.
   */
  const recordsOf = (document: StorageDocument, collection: string) => (document.collections[collection] ??= {})

  return {
    get: (collection, key) => run((document) => ({ result: structuredClone(document.collections[collection]?.[key]), changed: false })),

    list: (collection, where, { limit, after } = {}) =>
      run((document) => {
        const entries = Object.entries(document.collections[collection] ?? {})
          .filter(([key, record]) => (after === undefined || key > after) && (!where || storageMatches(record, where)))
          .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        return { result: entries.slice(0, limit).map(([key, record]) => ({ key, record: structuredClone(record) })), changed: false }
      }),

    create: (collection, key, record) =>
      run((document) => {
        const records = recordsOf(document, collection)
        if (key in records) throw new StorageError('exists', collection, key)
        records[key] = structuredClone(record)
        return { result: undefined, changed: true }
      }),

    update: (collection, key, changes, condition) =>
      run((document) => {
        const records = recordsOf(document, collection)
        const current = records[key]
        if (!current) throw new StorageError('missing', collection, key)
        if (condition && !storageMatches(current, condition)) throw new StorageError('conflict', collection, key)
        const next = { ...current, ...structuredClone(changes) }
        records[key] = next
        return { result: structuredClone(next), changed: true }
      }),

    delete: (collection, key) =>
      run((document) => {
        const records = document.collections[collection]
        const current = records?.[key]
        if (!records || !current) return { result: undefined, changed: false }
        delete records[key]
        return { result: current, changed: true }
      }),
  }
}

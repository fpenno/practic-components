import type { StorageEngine } from './engine'

/**
 * Copy collections from one engine to another, such as from the JSON file to a database, through the CRUD every engine
 * implements. Records keep their keys; a key the target already holds stops the migration with `StorageError` `exists`,
 * so nothing is overwritten.
 *
 * @param from - Engine read.
 * @param to - Engine written.
 * @param collections - Collections to copy.
 * @returns How many records each collection copied.
 */
export async function storageMigrate(from: StorageEngine, to: StorageEngine, collections: readonly string[]) {
  const copied: Record<string, number> = {}
  for (const collection of collections) {
    const entries = await from.list(collection)
    for (const { key, record } of entries) await to.create(collection, key, record)
    copied[collection] = entries.length
  }
  return copied
}

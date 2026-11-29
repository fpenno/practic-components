import type { StorageEngine } from './engine'

/**
 * Give part of an engine its own collections, so several apps share one store without meeting: every collection is
 * kept as `<namespace>/<collection>`. Records and their guarantees are the engine's own.
 *
 * @param engine - Engine shared.
 * @param namespace - Prefix of this part's collections, such as an app's id.
 */
export function storageNamespace(engine: StorageEngine, namespace: string): StorageEngine {
  const scoped = (collection: string) => `${namespace}/${collection}`
  return {
    get: (collection, key) => engine.get(scoped(collection), key),
    list: (collection, where, page) => engine.list(scoped(collection), where, page),
    create: (collection, key, record) => engine.create(scoped(collection), key, record),
    update: (collection, key, changes, condition) => engine.update(scoped(collection), key, changes, condition),
    delete: (collection, key) => engine.delete(scoped(collection), key),
  }
}

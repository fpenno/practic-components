import { v4 as uuidv4, v5 as uuidv5, validate } from 'uuid'

/** Namespace of the package's fixed ids, which keeps them apart from `uuidv5` ids made by anything else. */
export const FORCE_GRAPH_ID_NAMESPACE = '03f088dd-3795-47a9-9aa9-9e4e87b99a40'

/** What a graph id names, and so the prefix it starts with. */
export type ForceGraphIdKind = 'node' | 'link'

/**
 * Check whether a value already is an id of the package's form, `<kind>#<uuid>`, such as one a layout produced, so it
 * can be kept rather than derived again.
 *
 * @param value - Id to test.
 * @param kind - Kind the id must name.
 */
export function isGraphId(value: string, kind: ForceGraphIdKind) {
  return value.startsWith(`${kind}#`) && validate(value.slice(kind.length + 1))
}

/**
 * Create an id of the form `<kind>#<uuid>`: a fresh `uuidv4` by default, or, given a key, a `uuidv5` derived from it,
 * which is the same every time the same key and namespace are given.
 *
 * @param kind - What the id names, such as `node`.
 * @param key - Caller's own identifier to derive a fixed id from.
 * @param namespace - Uuid namespace of the derived id.
 */
function createGraphId(kind: ForceGraphIdKind, key: string | undefined, namespace: string) {
  return `${kind}#${key === undefined ? uuidv4() : uuidv5(key, namespace)}`
}

/**
 * Create a node id, `node#<uuid>`, the pattern both graphs share: new on every call, or fixed for a given key.
 *
 * @param key - Caller's own node identifier; the same key always gives the same id.
 * @param namespace - Uuid namespace of a fixed id, {@link FORCE_GRAPH_ID_NAMESPACE} unless the caller has their own.
 */
export function nodeCreateId(key?: string, namespace = FORCE_GRAPH_ID_NAMESPACE) {
  return createGraphId('node', key, namespace)
}

/**
 * Create a link id, `link#<uuid>`, the pattern both graphs share: new on every call, or fixed for a given key.
 *
 * @param key - Caller's own link identifier; the same key always gives the same id.
 * @param namespace - Uuid namespace of a fixed id, {@link FORCE_GRAPH_ID_NAMESPACE} unless the caller has their own.
 */
export function linkCreateId(key?: string, namespace = FORCE_GRAPH_ID_NAMESPACE) {
  return createGraphId('link', key, namespace)
}

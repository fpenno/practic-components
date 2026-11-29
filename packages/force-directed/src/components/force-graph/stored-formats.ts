import { persistFormat, persistIsValue, type PersistStorable, type PersistValue } from '@practic/bui/persist'
import type { ForceGraphCoords3DRes, ForceGraphLink3D, ForceGraphNode3D } from '@/layout/coords'
import { FORCE_GRAPH_CAMERA_TYPES, type ForceGraphView } from './force-graph-camera'
import { isHexColor, isOptionValue, LINK_ANIMATIONS, LINK_CURVES, type NodesGraphRegistry, type NodesGraphSettings } from './nodes-graph-data'
import type { NodesGraphView } from './nodes-graph-view'

// How each value the graphs store is written and read back across releases, with `persistFormat`: version 1 is the
// value as releases before formats stored it (version 0) with its version added, so both read the same way. A value
// this release cannot read shows as its initial one, as does one a newer release wrote. A release that changes a
// value's shape raises its version, reads every earlier one, and adds its fixture (`fixtures/<release>.json`).

/**
 * Narrows a stored value to a plain object, as persist reads objects back (a `Map`, a `Date` or an array is not one).
 *
 * @param value - The stored value.
 */
export const isStoredObject = (value: PersistStorable | undefined): value is { [key: string]: PersistStorable } =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype

/**
 * Narrows a stored value to a finite number.
 *
 * @param value - The stored value.
 */
const isFinite = (value: PersistStorable | undefined): value is number => typeof value === 'number' && Number.isFinite(value)

/**
 * The fields of a stored node or link that are JSON, which the graphs keep as they were written (labels, colors, curves).
 *
 * @param object - The stored node or link.
 */
const jsonFields = (object: { [key: string]: PersistStorable }): { [key: string]: PersistValue } =>
  Object.fromEntries(Object.entries(object).filter((entry): entry is [string, PersistValue] => persistIsValue(entry[1])))

/**
 * Reads a stored node: its id and its position, with its other JSON fields.
 *
 * @param value - The stored node.
 */
function storedNode(value: PersistStorable): ForceGraphNode3D | undefined {
  if (!isStoredObject(value) || typeof value.id !== 'string') return undefined
  const { x, y, z } = value
  if (!isFinite(x) || !isFinite(y) || (z !== undefined && !isFinite(z))) return undefined
  return { ...jsonFields(value), id: value.id, x, y, ...(z === undefined ? {} : { z }) }
}

/**
 * Reads a stored link end: a node id, or the node's id and position, as the force graph stores them to draw links
 * without looking their nodes up.
 *
 * @param value - The stored end.
 */
const storedLinkEnd = (value: PersistStorable | undefined) =>
  typeof value === 'string' ? value : value === undefined ? undefined : storedNode(value)

/**
 * Reads a stored link: its two ends, with its other JSON fields.
 *
 * @param value - The stored link.
 */
function storedLink(value: PersistStorable): ForceGraphLink3D | undefined {
  if (!isStoredObject(value)) return undefined
  const source = storedLinkEnd(value.source)
  const target = storedLinkEnd(value.target)
  if (!source || !target) return undefined
  return { ...jsonFields(value), source, target }
}

/**
 * How a graph's nodes and links are stored, the force graph's laid-out coordinates and the nodes graph's graphs alike.
 * One node or link this release cannot read refuses the whole graph, which then reads as empty, rather than showing
 * links to nodes left out.
 */
export const forceGraphCoordsFormat = persistFormat<ForceGraphCoords3DRes>({
  version: 1,
  read: (stored) => {
    if (!isStoredObject(stored) || !Array.isArray(stored.nodes) || !Array.isArray(stored.links)) return undefined
    const nodes = stored.nodes.map(storedNode)
    const links = stored.links.map(storedLink)
    return nodes.every((node) => node !== undefined) && links.every((link) => link !== undefined) ? { nodes, links } : undefined
  },
})

/**
 * Reads a stored point in 3D, as `[x, y, z]`.
 *
 * @param value - The stored point.
 */
const storedPoint = (value: PersistStorable | undefined): [number, number, number] | undefined => {
  if (!Array.isArray(value) || value.length !== 3) return undefined
  const [x, y, z] = value
  return isFinite(x) && isFinite(y) && isFinite(z) ? [x, y, z] : undefined
}

/** How the force graph's camera is stored: where it sits, what it looks at, how it projects and how far it zooms. */
export const forceGraphViewFormat = persistFormat<ForceGraphView>({
  version: 1,
  read: (stored) => {
    if (!isStoredObject(stored)) return undefined
    const position = storedPoint(stored.position)
    const target = storedPoint(stored.target)
    const { camera, fov, zoom } = stored
    if (!position || !target || typeof camera !== 'string' || !isOptionValue(FORCE_GRAPH_CAMERA_TYPES, camera)) return undefined
    return isFinite(fov) && isFinite(zoom) && zoom > 0 ? { position, target, camera, fov, zoom } : undefined
  },
})

/** How the nodes graph's list of graphs is stored; an active id naming none of them falls back to the first. */
export const nodesGraphRegistryFormat = persistFormat<NodesGraphRegistry>({
  version: 1,
  read: (stored) => {
    if (!isStoredObject(stored) || !Array.isArray(stored.graphs)) return undefined
    const graphs = stored.graphs.flatMap((entry) =>
      isStoredObject(entry) && typeof entry.id === 'string' && typeof entry.label === 'string' ? [{ id: entry.id, label: entry.label }] : [],
    )
    const [first] = graphs
    return first ? { activeId: graphs.find((graph) => graph.id === stored.activeId)?.id ?? first.id, graphs } : undefined
  },
})

/** How the nodes graph's settings are stored: the curve, animation and colors of new links and nodes. */
export const nodesGraphSettingsFormat = persistFormat<NodesGraphSettings>({
  version: 1,
  read: (stored) => {
    if (!isStoredObject(stored)) return undefined
    const { defaultCurve, defaultAnimation, defaultNodeColor, defaultLinkColor } = stored
    if (typeof defaultCurve !== 'string' || !isOptionValue(LINK_CURVES, defaultCurve)) return undefined
    if (typeof defaultAnimation !== 'string' || !isOptionValue(LINK_ANIMATIONS, defaultAnimation)) return undefined
    const settings: NodesGraphSettings = { defaultCurve, defaultAnimation }
    // a color is optional, and one that is not a `#rrggbb` color is left out
    if (typeof defaultNodeColor === 'string' && isHexColor(defaultNodeColor)) settings.defaultNodeColor = defaultNodeColor
    if (typeof defaultLinkColor === 'string' && isHexColor(defaultLinkColor)) settings.defaultLinkColor = defaultLinkColor
    return settings
  },
})

/** How the nodes graph's view is stored: the point it centres and its zoom. */
export const nodesGraphViewFormat = persistFormat<NodesGraphView>({
  version: 1,
  read: (stored) => {
    if (!isStoredObject(stored)) return undefined
    const { x, y, zoom } = stored
    return isFinite(x) && isFinite(y) && isFinite(zoom) && zoom > 0 ? { x, y, zoom } : undefined
  },
})

import { isFiniteNumber, jsonIsObject, type ValidationResult } from '@practic/bui/lib'
import { persistFormat, type PersistStorable, type PersistValue } from '@practic/bui/persist'
import type { ForceGraphCoords3DRes, ForceGraphNode3D } from '@/layout/coords'
import { forceGraphToJson } from '@/layout/json'
import { FORCE_GRAPH_GEOMETRIES, type ForceGraphGeometryType } from './force-graph-instances'
import { graphFileNode, graphFileRead, LABEL_MAX_LENGTH, labelRead, linkReadEndId } from './nodes-graph-data'
import { isStoredObject } from './stored-formats'

export const FORCE_GRAPH_MIN_NODES = 2
export const FORCE_GRAPH_MAX_NODES = 100_000
export const FORCE_GRAPH_MIN_DISTANCE = 1
export const FORCE_GRAPH_MAX_DISTANCE = 1_000

/** One generated graph. Its node count and link distance determine its layout, so together they form its id. */
export type ForceGraphGeneration = {
  id: string
  /** Number of nodes. */
  count: number
  /** Link distance. */
  distance: number
  /** Label of the graph, or empty to keep the existing one. */
  label: string
  /** Geometry of a newly registered graph. */
  geometry: ForceGraphGeometryType
}

/** Every graph generated so far, and the one currently shown. */
export type ForceGraphGenerations = {
  activeId: string
  generations: ForceGraphGeneration[]
}

/** Content of a downloaded force graph file. */
export type ForceGraphFile = Pick<ForceGraphGeneration, 'label' | 'distance' | 'geometry'> & ForceGraphCoords3DRes

/** The geometries' names, in the order the settings offer them. */
export const FORCE_GRAPH_GEOMETRY_TYPES: ForceGraphGeometryType[] = Object.keys(FORCE_GRAPH_GEOMETRIES).filter(isGeometryType)

/**
 * Build the id, and so the storage key suffix, of the graph generated with a node count and link distance.
 *
 * @param count - Number of nodes.
 * @param distance - Link distance.
 */
export function forceGraphGetGenerationId(count: number, distance: number) {
  return `${count}-${distance}`
}

/**
 * Check whether a stored value names a supported geometry.
 *
 * @param value - Stored value to test.
 */
function isGeometryType(value: PersistValue | undefined): value is ForceGraphGeometryType {
  return typeof value === 'string' && Object.hasOwn(FORCE_GRAPH_GEOMETRIES, value)
}

/**
 * Turn JSON loaded from a file into a force graph and its generation settings, rejecting anything that would render
 * incorrectly. Links are rebuilt in the compact form generated graphs are stored in.
 *
 * @param value - Parsed file content.
 */
export function forceGraphValidateFile(value: PersistValue): ValidationResult<ForceGraphFile> {
  const file = graphFileRead(value)
  if (!file.ok) return file
  if (file.value.nodes.length < FORCE_GRAPH_MIN_NODES || file.value.nodes.length > FORCE_GRAPH_MAX_NODES) {
    return { ok: false, error: `A graph needs between ${FORCE_GRAPH_MIN_NODES} and ${FORCE_GRAPH_MAX_NODES} nodes.` }
  }

  const { distance } = file.value
  if (!isFiniteNumber(distance) || distance < FORCE_GRAPH_MIN_DISTANCE || distance > FORCE_GRAPH_MAX_DISTANCE) {
    return { ok: false, error: `"distance" must be a number between ${FORCE_GRAPH_MIN_DISTANCE} and ${FORCE_GRAPH_MAX_DISTANCE}.` }
  }
  const label = labelRead(file.value.label, 'Imported')
  if (label === undefined) return { ok: false, error: `"label" must be text of at most ${LABEL_MAX_LENGTH} characters.` }
  const geometry = file.value.geometry ?? 'sphere'
  if (!isGeometryType(geometry)) return { ok: false, error: `"geometry" must be one of: ${Object.keys(FORCE_GRAPH_GEOMETRIES).join(', ')}.` }

  const nodes: ForceGraphNode3D[] = []
  const ids = new Set<string>()

  for (const [index, item] of file.value.nodes.entries()) {
    const read = graphFileNode(item, index, ids)
    if (!read.ok) return read
    const { node, name } = read.value
    if (!isFiniteNumber(node.x) || !isFiniteNumber(node.y) || !isFiniteNumber(node.z)) {
      return { ok: false, error: `${name} needs numeric "x", "y" and "z" coordinates.` }
    }

    const label = labelRead(node.label, '')
    if (label === undefined) return { ok: false, error: `${name} "label" must be text of at most ${LABEL_MAX_LENGTH} characters.` }

    const parsed = { id: node.id, x: node.x, y: node.y, z: node.z }
    ids.add(node.id)
    nodes.push(label ? { ...parsed, label } : parsed)
  }

  const links: ForceGraphFile['links'] = []

  for (const [index, link] of file.value.links.entries()) {
    const source = jsonIsObject(link) ? linkReadEndId(link.source) : undefined
    const target = jsonIsObject(link) ? linkReadEndId(link.target) : undefined
    if (!source || !target || !ids.has(source) || !ids.has(target)) {
      return { ok: false, error: `Link ${index + 1} must connect two existing node ids.` }
    }

    // links kept from before they carried ids load without one
    const id = jsonIsObject(link) && typeof link.id === 'string' ? link.id : undefined
    links.push(id ? { id, source, target } : { source, target })
  }

  // stored links carry their ends' coordinates, so they draw without looking their nodes up
  return { ok: true, value: { label, distance, geometry, ...forceGraphToJson({ nodes, links }, { linkEnds: 'coords' }) } }
}

/**
 * Reads one stored graph of the list, or nothing when it is not one this release can show.
 *
 * @param value - The stored entry.
 */
function generationRead(value: PersistStorable): ForceGraphGeneration | undefined {
  if (!isStoredObject(value)) return undefined
  const { id, count, distance, geometry } = value
  const label = typeof value.label === 'string' ? labelRead(value.label, '') : undefined
  if (typeof id !== 'string' || label === undefined || typeof geometry !== 'string' || !isGeometryType(geometry)) return undefined
  if (typeof count !== 'number' || !isFiniteNumber(count) || count < FORCE_GRAPH_MIN_NODES || count > FORCE_GRAPH_MAX_NODES) return undefined
  if (typeof distance !== 'number' || !isFiniteNumber(distance) || distance < FORCE_GRAPH_MIN_DISTANCE || distance > FORCE_GRAPH_MAX_DISTANCE)
    return undefined
  return { id, count, distance, label, geometry }
}

/**
 * How the list of generated graphs is stored: version 1, the list as releases before formats stored it (version 0)
 * with its version added. Entries this release cannot show are left out, an active id naming none of the rest falls
 * back to the first, and a list with no graph it can show reads as the initial one.
 */
export const forceGraphGenerationsFormat = persistFormat<ForceGraphGenerations>({
  version: 1,
  read: (stored) => {
    if (!isStoredObject(stored) || !Array.isArray(stored.generations)) return undefined
    const generations = stored.generations.flatMap((entry) => generationRead(entry) ?? [])
    const [first] = generations
    if (!first) return undefined
    return { activeId: generations.find((item) => item.id === stored.activeId)?.id ?? first.id, generations }
  },
})

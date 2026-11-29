import { isFiniteNumber, jsonIsObject, type ValidationResult } from '@practic/bui/lib'
import type { PersistValue } from '@practic/bui/persist'
import type { ForceGraphCoords3DRes, ForceGraphLink3D, ForceGraphNode3D } from '@/layout/coords'
import { graphFileNode, graphFileRead, linkReadEndId } from './nodes-graph-data'

/**
 * Check that a stored coordinate is a finite number, or absent.
 *
 * @param value - Stored value.
 */
function isCoordinate(value: PersistValue | undefined): value is number | undefined {
  return value === undefined || isFiniteNumber(value)
}

/**
 * Check that a stored pin (`fx`, `fy` or `fz`) is a finite number, absent, or `null`, which pins nothing.
 *
 * @param value - Stored value.
 */
function isPin(value: PersistValue | undefined): value is number | null | undefined {
  return value === null || isCoordinate(value)
}

/**
 * Turn JSON loaded from a file into a graph a layout accepts: `nodes` with string ids and numeric coordinates where
 * they have any, and `links` whose ends name nodes, by id or as `{ id }`. Every other field is kept as it is. Whether
 * ids repeat or link ends exist is left to the layout, which names the offending node or link.
 *
 * @param value - Parsed file content.
 */
export function forceGraphValidateJson(value: PersistValue): ValidationResult<ForceGraphCoords3DRes> {
  const file = graphFileRead(value)
  if (!file.ok) return file

  const nodes: ForceGraphNode3D[] = []
  for (const [index, item] of file.value.nodes.entries()) {
    const read = graphFileNode(item, index)
    if (!read.ok) return read
    const { node, name } = read.value
    const { x, y, z, fx, fy, fz } = node
    if (!isCoordinate(x) || !isCoordinate(y) || !isCoordinate(z) || !isPin(fx) || !isPin(fy) || !isPin(fz)) {
      return { ok: false, error: `${name} coordinates must be numbers.` }
    }
    nodes.push({ ...node, x, y, z, fx, fy, fz })
  }

  const links: ForceGraphLink3D[] = []
  for (const [index, link] of file.value.links.entries()) {
    const name = `Link ${index + 1}`
    const source = jsonIsObject(link) ? linkReadEndId(link.source) : undefined
    const target = jsonIsObject(link) ? linkReadEndId(link.target) : undefined
    if (!jsonIsObject(link) || !source || !target) return { ok: false, error: `${name} needs a "source" and a "target" node id.` }
    if (link.id !== undefined && typeof link.id !== 'string') return { ok: false, error: `${name} "id" must be text.` }
    links.push({ ...link, id: link.id, source, target })
  }

  return { ok: true, value: { nodes, links } }
}

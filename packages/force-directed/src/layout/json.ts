import { linkGetNodeId, type ForceGraphCoords3DRes, type ForceGraphLink3D, type ForceGraphNode3D } from './coords'

/** How a JSON graph's links name their ends: by node id, or as `{ id, x, y, z }` copies of the nodes' coordinates. */
export type ForceGraphLinkEnds = 'id' | 'coords'

/**
 * Turn a graph into plain JSON: nodes keep their own fields and coordinates but lose the simulation's bookkeeping
 * (`index` and velocities), and links name their ends instead of holding the nodes. Works on a layout's result, whose
 * link ends are nodes, and on a graph whose link ends are already ids.
 *
 * With `linkEnds: 'coords'`, each end is `{ id, x, y, z }`, the form `ForceGraph` stores, so a link can be drawn without
 * looking its nodes up.
 *
 * @param graph - Graph to convert, which is left unchanged.
 * @param options - Conversion options.
 * @param options.linkEnds - How links name their ends; `'id'` by default.
 */
export function forceGraphToJson<Node extends ForceGraphNode3D, Link extends ForceGraphLink3D<Node>>(
  graph: ForceGraphCoords3DRes<Node, Link>,
  options?: { linkEnds?: 'id' },
): ForceGraphCoords3DRes<Node, Link>
export function forceGraphToJson(graph: ForceGraphCoords3DRes, options: { linkEnds: ForceGraphLinkEnds }): ForceGraphCoords3DRes
export function forceGraphToJson(graph: ForceGraphCoords3DRes, { linkEnds = 'id' }: { linkEnds?: ForceGraphLinkEnds } = {}): ForceGraphCoords3DRes {
  const nodes = graph.nodes.map((node) => {
    const copy = { ...node }
    delete copy.index
    delete copy.vx
    delete copy.vy
    delete copy.vz
    return copy
  })
  const nodesById = new Map(nodes.map((node) => [node.id, node]))

  /**
   * Name a link end the chosen way.
   *
   * @param end - Link source or target: a node, or a node id.
   */
  const toEnd = (end: ForceGraphLink3D['source']): ForceGraphLink3D['source'] => {
    const id = linkGetNodeId(end)
    const node = nodesById.get(id)
    if (linkEnds === 'id' || !node) return id
    return node.z === undefined ? { id, x: node.x, y: node.y } : { id, x: node.x, y: node.y, z: node.z }
  }

  const links = graph.links.map((link) => {
    const copy = { ...link, source: toEnd(link.source), target: toEnd(link.target) }
    delete copy.index
    return copy
  })

  return { nodes, links }
}

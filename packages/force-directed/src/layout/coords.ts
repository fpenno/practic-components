import type { SimulationLinkDatum3D, SimulationNodeDatum3D } from '@/lib/d3-force-3d'
import type { PersistValue } from '@practic/persist'

export interface ForceGraphNode3D extends SimulationNodeDatum3D {
  id: string
  /** Name given to the node by the user. */
  label?: string
  [key: string]: PersistValue | undefined
}

/** A link between nodes; once laid out, its ends are the nodes themselves. */
export interface ForceGraphLink3D<Node extends ForceGraphNode3D = ForceGraphNode3D> extends SimulationLinkDatum3D<Node> {
  /** Link id, `link#<uuid>`; links stored before they carried ids have none. */
  id?: string
  [key: string]: PersistValue | undefined
}

/** A graph's nodes and links; a layout keeps the caller's own node and link types. */
export type ForceGraphCoords3DRes<Node extends ForceGraphNode3D = ForceGraphNode3D, Link extends ForceGraphLink3D<Node> = ForceGraphLink3D<Node>> = {
  nodes: Node[]
  links: Link[]
}

/** Where a node sits, in the graph's own units. */
export type ForceGraphPosition = Pick<ForceGraphNode3D, 'x' | 'y' | 'z'>

/**
 * Resolve a link endpoint to its node id, whether the link stores ids or the simulation replaced them with nodes.
 *
 * @param end - Link source or target.
 */
export function linkGetNodeId(end: ForceGraphLink3D['source']) {
  return typeof end === 'object' ? end.id : String(end)
}

/**
 * Return graph coordinates with one node moved, keeping coordinates copied into its link endpoints in sync.
 *
 * @param coords - Current graph coordinates.
 * @param nodeId - Id of the node to move.
 * @param position - New node coordinates.
 */
export function forceGraphMoveNode(coords: ForceGraphCoords3DRes, nodeId: string, position: ForceGraphPosition): ForceGraphCoords3DRes {
  const moveEnd = (end: ForceGraphLink3D['source']) => (typeof end === 'object' && end.id === nodeId ? { ...end, ...position } : end)

  return {
    nodes: coords.nodes.map((node) => (node.id === nodeId ? { ...node, ...position } : node)),
    links: coords.links.map((link) => ({ ...link, source: moveEnd(link.source), target: moveEnd(link.target) })),
  }
}

/**
 * Return graph coordinates with one node's label changed; an empty label removes it.
 *
 * @param coords - Current graph coordinates.
 * @param nodeId - Id of the node to label.
 * @param label - New label of the node.
 */
export function forceGraphLabelNode(coords: ForceGraphCoords3DRes, nodeId: string, label: string): ForceGraphCoords3DRes {
  // link endpoints copy only coordinates, so they keep no label to update
  return { ...coords, nodes: coords.nodes.map((node) => (node.id === nodeId ? { ...node, label: label || undefined } : node)) }
}

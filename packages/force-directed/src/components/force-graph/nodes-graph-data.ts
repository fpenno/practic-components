import { isFiniteNumber, jsonIsObject, type JsonObject, type ValidationResult } from '@practic/bui/lib'
import type { Theme } from '@practic/bui/app'
import type { PersistValue } from '@practic/bui/persist'
import { linkCreateId, nodeCreateId } from '@/layout/ids'
import { forceGraphLayout, type ForceGraphLayoutOptions } from '@/layout/layout'
import { linkGetNodeId, forceGraphMoveNode, type ForceGraphCoords3DRes, type ForceGraphLink3D, type ForceGraphNode3D } from '@/layout/coords'

export const LABEL_MAX_LENGTH = 50
export const NODE_DEFAULT_COLOR = '#204090'
/** Color of links without their own, matching the page text of each color mode so links stay visible in both. */
export const LINK_THEME_COLORS: Record<Theme, string> = { light: '#1f1f1f', dark: '#ffffff' }

/** Page background of each color mode, which link labels are haloed with so they read over the lines beneath. */
export const GRAPH_BACKGROUND_COLORS: Record<Theme, string> = { light: '#fafafa', dark: '#242424' }

const HEX_COLOR = /^#[0-9a-f]{6}$/i

/** How a link can run between its nodes; the caller's labels name each. */
export const LINK_CURVES = ['straight', 'quadratic', 'cubic', 'step'] as const

export type LinkCurve = (typeof LINK_CURVES)[number]

/** How a link can move; the caller's labels name each. */
export const LINK_ANIMATIONS = ['none', 'flow', 'pulse'] as const

export type LinkAnimation = (typeof LINK_ANIMATIONS)[number]

/**
 * How new nodes and links look, set in the settings panel or copied from a clicked node or link. Settings stored
 * before the colors existed lack them, which reads as the default node color and links following the color mode.
 */
export type NodesGraphSettings = {
  defaultCurve: LinkCurve
  defaultAnimation: LinkAnimation
  /** Fill of new nodes. */
  defaultNodeColor?: string
  /** Color of new links; without one they follow the color mode, as in {@link LINK_THEME_COLORS}. */
  defaultLinkColor?: string
}

export const NODES_GRAPH_DEFAULT_SETTINGS: NodesGraphSettings = {
  defaultCurve: 'quadratic',
  defaultAnimation: 'flow',
}

/** A graph the nodes graph keeps, with its content and view stored under attributes named after its id. */
export type NodesGraphEntry = { id: string; label: string }

/** Every graph the nodes graph keeps, and the one shown. */
export type NodesGraphRegistry = { activeId: string; graphs: NodesGraphEntry[] }

/** Editable fields of a node, stored on the node alongside its id and position. */
export type NodePatch = {
  /** Label shown on the node. */
  label?: string
  /** Fill color of the node. */
  color?: string
}

/** Editable fields of a link, stored on the link alongside its endpoints. */
export type LinkPatch = NodePatch & { curve?: LinkCurve; animation?: LinkAnimation }

/** Ids of the nodes a link runs from and to, which identify it: two nodes hold at most one link in each direction. */
export type LinkEnds = { source: string; target: string }

/**
 * Check whether a stored value is one of a list's values.
 *
 * @param options - Allowed values.
 * @param value - Stored value to test.
 */
export function isOptionValue<T extends string>(options: readonly T[], value: PersistValue | undefined): value is T {
  return options.some((option) => option === value)
}

/**
 * Create a node with a fresh id, labelled with the moment it was created unless a label is given.
 *
 * @param node - Position and optional appearance of the new node.
 */
export function nodeCreate({
  x,
  y,
  label = new Date().toLocaleString(),
  color = NODE_DEFAULT_COLOR,
}: NodePatch & {
  /** Horizontal world coordinate. */
  x: number
  /** Vertical world coordinate. */
  y: number
}): ForceGraphNode3D {
  return { id: nodeCreateId(), label, color, x, y }
}

/**
 * Create a link with a fresh id, drawn with the curve, animation and color chosen for new links.
 *
 * @param ends - Nodes the link runs from and to.
 * @param settings - Defaults for new links.
 */
export function linkCreate(ends: LinkEnds, settings: NodesGraphSettings): ForceGraphLink3D {
  const link: ForceGraphLink3D = { id: linkCreateId(), ...ends, curve: settings.defaultCurve, animation: settings.defaultAnimation }
  return settings.defaultLinkColor ? { ...link, color: settings.defaultLinkColor } : link
}

/**
 * Return graph coordinates with editable fields of one node replaced.
 *
 * @param coords - Current graph coordinates.
 * @param id - Id of the node to change.
 * @param patch - Values to store on the node.
 */
export function nodePatch(coords: ForceGraphCoords3DRes, id: string, patch: NodePatch): ForceGraphCoords3DRes {
  return { ...coords, nodes: coords.nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)) }
}

/**
 * Return graph coordinates without some nodes and without any link attached to them.
 *
 * @param coords - Current graph coordinates.
 * @param ids - Ids of the nodes to remove.
 */
export function nodesRemove(coords: ForceGraphCoords3DRes, ids: string[]): ForceGraphCoords3DRes {
  const removed = new Set(ids)
  return {
    nodes: coords.nodes.filter((node) => !removed.has(node.id)),
    links: coords.links.filter((link) => !removed.has(linkGetNodeId(link.source)) && !removed.has(linkGetNodeId(link.target))),
  }
}

/**
 * Return graph coordinates without one node and without any link attached to it.
 *
 * @param coords - Current graph coordinates.
 * @param id - Id of the node to remove.
 */
export function nodeRemove(coords: ForceGraphCoords3DRes, id: string): ForceGraphCoords3DRes {
  return nodesRemove(coords, [id])
}

/**
 * Return graph coordinates with some nodes shifted by the same offset, so they move together and keep their layout.
 *
 * @param coords - Current graph coordinates.
 * @param ids - Ids of the nodes to move.
 * @param offset - Distance to move them.
 * @param offset.x - Horizontal distance, in world units.
 * @param offset.y - Vertical distance, in world units.
 */
export function nodesMove(coords: ForceGraphCoords3DRes, ids: string[], { x, y }: { x: number; y: number }): ForceGraphCoords3DRes {
  return ids.reduce((graph, id) => {
    const node = graph.nodes.find((item) => item.id === id)
    return node ? forceGraphMoveNode(graph, id, { x: (node.x ?? 0) + x, y: (node.y ?? 0) + y }) : graph
  }, coords)
}

/**
 * Read the ids of the nodes a link runs from and to.
 *
 * @param link - Graph link, whose endpoints may be ids or nodes.
 */
export function linkGetEnds(link: ForceGraphLink3D): LinkEnds {
  return { source: linkGetNodeId(link.source), target: linkGetNodeId(link.target) }
}

/**
 * Check whether a link runs from one node to another, in that direction.
 *
 * @param link - Link to test.
 * @param ends - Nodes the link must run from and to.
 */
function runsBetween(link: ForceGraphLink3D, { source, target }: LinkEnds) {
  return linkGetNodeId(link.source) === source && linkGetNodeId(link.target) === target
}

/**
 * Find the link running from one node to another.
 *
 * @param coords - Current graph coordinates.
 * @param ends - Nodes the link runs from and to.
 * @returns The link's index, or `-1` when no link runs that way.
 */
export function linkFindIndex(coords: ForceGraphCoords3DRes, ends: LinkEnds) {
  return coords.links.findIndex((link) => runsBetween(link, ends))
}

/**
 * Return graph coordinates with a link added, overwriting the link already running in the same direction, since two
 * nodes hold at most one link each way.
 *
 * @param coords - Current graph coordinates.
 * @param link - Link to store.
 * @param at - Index the link takes when it overwrites none; defaults to the end.
 */
export function linkSet(coords: ForceGraphCoords3DRes, link: ForceGraphLink3D, at = coords.links.length): ForceGraphCoords3DRes {
  const ends = linkGetEnds(link)
  const existing = linkFindIndex(coords, ends)
  const links = coords.links.filter((item) => !runsBetween(item, ends))
  links.splice(existing === -1 ? Math.min(at, links.length) : existing, 0, link)
  return { ...coords, links }
}

/**
 * Return graph coordinates without the link at one index.
 *
 * @param coords - Current graph coordinates.
 * @param index - Index of the link to remove.
 */
export function linkRemove(coords: ForceGraphCoords3DRes, index: number): ForceGraphCoords3DRes {
  return { ...coords, links: coords.links.filter((_, linkIndex) => linkIndex !== index) }
}

/**
 * Return graph coordinates with the link at one index changed.
 *
 * @param coords - Current graph coordinates.
 * @param index - Index of the link to change.
 * @param update - Produces the changed link from the current one.
 */
export function linkUpdate(
  coords: ForceGraphCoords3DRes,
  index: number,
  update: (link: ForceGraphLink3D) => ForceGraphLink3D,
): ForceGraphCoords3DRes {
  return { ...coords, links: coords.links.map((link, linkIndex) => (linkIndex === index ? update(link) : link)) }
}

/**
 * Return graph coordinates with the link at one index pointing the other way, overwriting the link that already ran
 * in that direction.
 *
 * @param coords - Current graph coordinates.
 * @param index - Index of the link to reverse.
 */
export function linkReverse(coords: ForceGraphCoords3DRes, index: number): ForceGraphCoords3DRes {
  const link = coords.links[index]
  if (!link) return coords
  return linkSet(linkRemove(coords, index), { ...link, source: link.target, target: link.source }, index)
}

/**
 * Read a node's label, falling back to its id when none was stored.
 *
 * @param node - Graph node to label.
 */
export function nodeGetLabel(node: ForceGraphNode3D) {
  return typeof node.label === 'string' ? node.label : node.id
}

/**
 * Read a node's color, falling back to the default node color when none was stored.
 *
 * @param node - Graph node to color.
 */
export function nodeGetColor(node: ForceGraphNode3D) {
  return typeof node.color === 'string' ? node.color : NODE_DEFAULT_COLOR
}

/**
 * Read a link's label, which is empty when none was stored.
 *
 * @param link - Graph link to label.
 */
export function linkGetLabel(link: ForceGraphLink3D) {
  return typeof link.label === 'string' ? link.label : ''
}

/**
 * Read a link's color, falling back to the color mode's link color when none was stored.
 *
 * @param link - Graph link to color.
 * @param themeColor - Color used when the link has none, from {@link LINK_THEME_COLORS}.
 */
export function linkGetColor(link: ForceGraphLink3D, themeColor: string) {
  return typeof link.color === 'string' ? link.color : themeColor
}

/**
 * Read a link's curve type, falling back to the curve links used before curves were configurable.
 *
 * @param link - Graph link to draw.
 */
export function linkGetCurve(link: ForceGraphLink3D): LinkCurve {
  return isOptionValue(LINK_CURVES, link.curve) ? link.curve : NODES_GRAPH_DEFAULT_SETTINGS.defaultCurve
}

/**
 * Read a link's animation, falling back to the flow animation links used before animations were configurable.
 *
 * @param link - Graph link to animate.
 */
export function linkGetAnimation(link: ForceGraphLink3D): LinkAnimation {
  return isOptionValue(LINK_ANIMATIONS, link.animation) ? link.animation : NODES_GRAPH_DEFAULT_SETTINGS.defaultAnimation
}

/**
 * Read a link endpoint from a file, which may hold a node id or a node object carrying its id.
 *
 * @param end - Stored link endpoint.
 * @returns The referenced node id, or `undefined` when the endpoint has none.
 */
export function linkReadEndId(end: PersistValue | undefined) {
  if (typeof end === 'string') return end
  if (jsonIsObject(end) && typeof end.id === 'string') return end.id
}

/**
 * Validate an optional label read from a file.
 *
 * @param value - Stored label.
 * @param fallback - Label used when none is stored.
 * @returns The label, or `undefined` when it is not a string within the length limit.
 */
export function labelRead(value: PersistValue | undefined, fallback: string) {
  const label = value ?? fallback
  return typeof label === 'string' && label.length <= LABEL_MAX_LENGTH ? label : undefined
}

/**
 * Validate an optional `#rrggbb` color read from a file.
 *
 * @param value - Stored color.
 * @param fallback - Color used when none is stored.
 * @returns The color, or `undefined` when it is not a six-digit hex color.
 */
function readColor(value: PersistValue | undefined, fallback: string) {
  const color = value ?? fallback
  return isHexColor(color) ? color : undefined
}

/**
 * Check whether a stored value is a `#rrggbb` color, the format color inputs edit.
 *
 * @param value - Stored value to test.
 */
export function isHexColor(value: PersistValue | undefined): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value)
}

/**
 * Read a graph file as an object with the `nodes` and `links` arrays every graph file holds, before each of their items
 * is read; its other fields stay as they are.
 *
 * @param value - Parsed file content.
 */
export function graphFileRead(value: PersistValue): ValidationResult<JsonObject & { nodes: PersistValue[]; links: PersistValue[] }> {
  if (!jsonIsObject(value) || !Array.isArray(value.nodes) || !Array.isArray(value.links)) {
    return { ok: false, error: 'Expected an object with "nodes" and "links" arrays.' }
  }
  return { ok: true, value: { ...value, nodes: value.nodes, links: value.links } }
}

/**
 * Read one node of a graph file as an object with a non-empty string id, named by its position for the errors that
 * follow; given the ids read so far, an id one of them already has is refused too.
 *
 * @param node - The node as the file holds it.
 * @param index - Its position in the file.
 * @param ids - Ids of the nodes read before it, when ids must be unique.
 */
export function graphFileNode(
  node: PersistValue,
  index: number,
  ids?: ReadonlySet<string>,
): ValidationResult<{ node: JsonObject & { id: string }; name: string }> {
  const name = `Node ${index + 1}`
  if (!jsonIsObject(node) || typeof node.id !== 'string' || !node.id) return { ok: false, error: `${name} needs a non-empty string "id".` }
  if (ids?.has(node.id)) return { ok: false, error: `Node id "${node.id}" is used more than once.` }
  return { ok: true, value: { node: { ...node, id: node.id }, name } }
}

/**
 * Turn JSON loaded from a file into nodes graph content, rejecting anything that would render incorrectly.
 *
 * @param value - Parsed file content.
 */
export function nodesGraphValidate(value: PersistValue): ValidationResult<ForceGraphCoords3DRes> {
  const file = graphFileRead(value)
  if (!file.ok) return file

  const nodes: ForceGraphNode3D[] = []
  const ids = new Set<string>()

  for (const [index, item] of file.value.nodes.entries()) {
    const read = graphFileNode(item, index, ids)
    if (!read.ok) return read
    const { node, name } = read.value
    if (!isFiniteNumber(node.x) || !isFiniteNumber(node.y)) return { ok: false, error: `${name} needs numeric "x" and "y" coordinates.` }

    const label = labelRead(node.label, node.id)
    if (label === undefined) return { ok: false, error: `${name} "label" must be text of at most ${LABEL_MAX_LENGTH} characters.` }
    const color = readColor(node.color, NODE_DEFAULT_COLOR)
    if (color === undefined) return { ok: false, error: `${name} "color" must be a hex color such as #204090.` }

    ids.add(node.id)
    nodes.push({ id: node.id, label, color, x: node.x, y: node.y })
  }

  const links: ForceGraphLink3D[] = []

  for (const [index, link] of file.value.links.entries()) {
    const name = `Link ${index + 1}`
    if (!jsonIsObject(link)) return { ok: false, error: `${name} must be an object.` }

    const source = linkReadEndId(link.source)
    const target = linkReadEndId(link.target)
    if (!source || !target || !ids.has(source) || !ids.has(target)) return { ok: false, error: `${name} must connect two existing node ids.` }
    if (source === target) return { ok: false, error: `${name} connects a node to itself.` }
    if (links.some((other) => runsBetween(other, { source, target }))) {
      return { ok: false, error: `${name} repeats a link from "${source}" to "${target}"; two nodes hold at most one link in each direction.` }
    }

    const label = labelRead(link.label, '')
    if (label === undefined) return { ok: false, error: `${name} "label" must be text of at most ${LABEL_MAX_LENGTH} characters.` }
    // A link without a color keeps following the color mode
    if (link.color !== undefined && !isHexColor(link.color)) return { ok: false, error: `${name} "color" must be a hex color such as #ffffff.` }
    if (link.curve !== undefined && !isOptionValue(LINK_CURVES, link.curve)) return { ok: false, error: `${name} has an unknown "curve".` }
    if (link.animation !== undefined && !isOptionValue(LINK_ANIMATIONS, link.animation)) {
      return { ok: false, error: `${name} has an unknown "animation".` }
    }

    // links saved before they carried ids load without one
    const id = typeof link.id === 'string' ? link.id : undefined
    links.push({ id, source, target, label, color: link.color, curve: link.curve, animation: link.animation })
  }

  return { ok: true, value: { nodes, links } }
}

/**
 * Forces the nodes graph is arranged with, sized to its nodes: links about three units long, and every node kept 1.2
 * units clear, so neighbours sit at least 2.4 apart and a node's label does not cover the next. The weak charge only
 * keeps unlinked groups from drifting together.
 */
export const NODES_GRAPH_ARRANGE_FORCES = {
  linkDistance: 3,
  linkStrength: 1,
  charge: -0.1,
  collide: 1.2,
  center: false,
} as const satisfies ForceGraphLayoutOptions['forces']

/**
 * Return the graph with its nodes arranged by a 2D force layout from where they are now, keeping some in place. Only
 * positions change: ids, labels, colours and links stay as they are.
 *
 * @param graph - Current graph content.
 * @param pinnedIds - Ids of nodes that keep their position, such as the selected ones.
 */
export function nodesGraphArrange(graph: ForceGraphCoords3DRes, pinnedIds: string[] = []): ForceGraphCoords3DRes {
  const pinned = new Set(pinnedIds)
  const { nodes } = forceGraphLayout({
    nodes: graph.nodes.map(({ id, x, y }) => (pinned.has(id) ? { id, x, y, fx: x, fy: y } : { id, x, y })),
    links: graph.links.map((link) => linkGetEnds(link)),
    dimensions: 2,
    forces: NODES_GRAPH_ARRANGE_FORCES,
  })

  // the layout keeps the nodes' order, so positions come back by index, whatever form the ids take
  return {
    ...graph,
    nodes: graph.nodes.map((node, index) => {
      const placed = nodes[index]
      return placed ? { ...node, x: placed.x, y: placed.y } : node
    }),
  }
}

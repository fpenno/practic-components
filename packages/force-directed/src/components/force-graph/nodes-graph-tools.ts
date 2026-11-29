import { isFiniteNumber, type JsonObject, type ValidationResult } from '@practic/bui/lib'
import type { ModelContextTool } from '@/lib/webmcp'
import type { Dispatch, SetStateAction } from 'react'
import { forceGraphMoveNode, type ForceGraphCoords3DRes, type ForceGraphLink3D, type ForceGraphNode3D } from '@/layout/coords'
import {
  linkCreate,
  nodeCreate,
  linkFindIndex,
  linkGetAnimation,
  linkGetColor,
  linkGetCurve,
  linkGetEnds,
  linkGetLabel,
  nodeGetColor,
  nodeGetLabel,
  isHexColor,
  isOptionValue,
  LABEL_MAX_LENGTH,
  LINK_ANIMATIONS,
  LINK_CURVES,
  nodePatch,
  labelRead,
  linkRemove,
  nodeRemove,
  linkReverse,
  linkSet,
  linkUpdate,
  type LinkEnds,
  type LinkPatch,
  type NodePatch,
  type NodesGraphSettings,
} from './nodes-graph-data'

/** What the tools read and change: the editor's current state, so agents and the user edit the same graph. */
export type NodesGraphToolsContext = {
  /** Returns the graph as last rendered. */
  getGraph: () => ForceGraphCoords3DRes
  /** Applies a change to the persisted graph. */
  setGraph: Dispatch<SetStateAction<ForceGraphCoords3DRes>>
  /** Returns the defaults for new links. */
  getSettings: () => NodesGraphSettings
  /** Returns the color links without their own are drawn with in the current color mode. */
  getLinkThemeColor: () => string
}

type ToolResult = ValidationResult<JsonObject>

const LABEL_SCHEMA = { type: 'string', maxLength: LABEL_MAX_LENGTH }
const COLOR_SCHEMA = { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', description: 'Hex color such as #204090.' }
const COORDINATE_SCHEMA = { type: 'number', description: 'World units; nodes are 1 unit wide, so keep them 2 or more apart.' }
const NODE_ID_SCHEMA = { type: 'string', description: 'Node id, as listed by get_nodes_graph.' }
const LINK_ENDS_SCHEMA = {
  source: { ...NODE_ID_SCHEMA, description: 'Id of the node the link starts from.' },
  target: { ...NODE_ID_SCHEMA, description: 'Id of the node the link points to.' },
}
const LINK_PATCH_SCHEMA = {
  label: LABEL_SCHEMA,
  color: COLOR_SCHEMA,
  curve: { type: 'string', enum: [...LINK_CURVES] },
  animation: { type: 'string', enum: [...LINK_ANIMATIONS] },
}

/**
 * Describe a node the way it is drawn, for agents to read.
 *
 * @param node - Graph node to describe.
 */
function describeNode(node: ForceGraphNode3D): JsonObject {
  return { id: node.id, label: nodeGetLabel(node), color: nodeGetColor(node), x: node.x ?? 0, y: node.y ?? 0 }
}

/**
 * Describe a link the way it is drawn, for agents to read.
 *
 * @param link - Graph link to describe.
 * @param themeColor - Color of links without their own.
 */
function describeLink(link: ForceGraphLink3D, themeColor: string): JsonObject {
  return {
    ...(typeof link.id === 'string' ? { id: link.id } : {}),
    ...linkGetEnds(link),
    label: linkGetLabel(link),
    color: linkGetColor(link, themeColor),
    curve: linkGetCurve(link),
    animation: linkGetAnimation(link),
  }
}

/**
 * Read a node id an agent passed, requiring that the node exists.
 *
 * @param graph - Current graph content.
 * @param value - Id from the tool input.
 * @param field - Input field the id came from, named in the error.
 */
function readNodeId(graph: ForceGraphCoords3DRes, value: JsonObject[string], field: string): ValidationResult<string> {
  if (typeof value !== 'string') return { ok: false, error: `"${field}" must be a node id.` }
  if (!graph.nodes.some((node) => node.id === value)) return { ok: false, error: `No node has the id "${value}" given as "${field}".` }
  return { ok: true, value }
}

/**
 * Read the link an agent named by its two nodes, requiring that the link exists.
 *
 * @param graph - Current graph content.
 * @param input - Tool input with `source` and `target` node ids.
 * @returns The link's ends and its index.
 */
function readLink(graph: ForceGraphCoords3DRes, input: JsonObject): ValidationResult<{ ends: LinkEnds; index: number }> {
  const { source, target } = input
  if (typeof source !== 'string' || typeof target !== 'string') return { ok: false, error: '"source" and "target" must be node ids.' }
  const index = linkFindIndex(graph, { source, target })
  if (index === -1) return { ok: false, error: `No link runs from "${source}" to "${target}".` }
  return { ok: true, value: { ends: { source, target }, index } }
}

/**
 * Read the label and color an agent passed, leaving out those it did not.
 *
 * @param input - Tool input.
 */
function readAppearance(input: JsonObject): ValidationResult<NodePatch> {
  const patch: NodePatch = {}
  if (input.label !== undefined) {
    const label = labelRead(input.label, '')
    if (label === undefined) return { ok: false, error: `"label" must be text of at most ${LABEL_MAX_LENGTH} characters.` }
    patch.label = label
  }
  if (input.color !== undefined) {
    if (!isHexColor(input.color)) return { ok: false, error: '"color" must be a hex color such as #204090.' }
    patch.color = input.color
  }
  return { ok: true, value: patch }
}

/**
 * Read the link fields an agent passed, leaving out those it did not.
 *
 * @param input - Tool input.
 */
function readLinkPatch(input: JsonObject): ValidationResult<LinkPatch> {
  const appearance = readAppearance(input)
  if (!appearance.ok) return appearance
  const patch: LinkPatch = appearance.value
  if (input.curve !== undefined) {
    if (!isOptionValue(LINK_CURVES, input.curve)) return { ok: false, error: `"curve" must be one of ${LINK_CURVES.join(', ')}.` }
    patch.curve = input.curve
  }
  if (input.animation !== undefined) {
    if (!isOptionValue(LINK_ANIMATIONS, input.animation)) {
      return { ok: false, error: `"animation" must be one of ${LINK_ANIMATIONS.join(', ')}.` }
    }
    patch.animation = input.animation
  }
  return { ok: true, value: patch }
}

/**
 * Read the optional `x` and `y` an agent passed.
 *
 * @param input - Tool input.
 */
function readPosition(input: JsonObject): ValidationResult<{ x?: number; y?: number }> {
  const { x, y } = input
  if ((x !== undefined && !isFiniteNumber(x)) || (y !== undefined && !isFiniteNumber(y))) return { ok: false, error: '"x" and "y" must be numbers.' }
  return { ok: true, value: { x, y } }
}

/**
 * Build the WebMCP tools that let an agent read the nodes graph and add, move, restyle, link, reverse and delete its
 * nodes and links, with the same rules the editor applies. Failures are returned as `{ ok: false, error }` rather
 * than thrown, because browsers hide thrown errors from the agent.
 *
 * @param context - The editor state the tools read and change.
 */
export function nodesGraphCreateTools({ getGraph, setGraph, getSettings, getLinkThemeColor }: NodesGraphToolsContext): ModelContextTool[] {
  return [
    {
      name: 'get_nodes_graph',
      title: 'Read the nodes graph',
      description: 'List every node (id, label, color, position) and every link (source and target node ids, label, color, curve, animation).',
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true },
      execute: (): ToolResult => {
        const { nodes, links } = getGraph()
        const themeColor = getLinkThemeColor()
        return { ok: true, value: { nodes: nodes.map(describeNode), links: links.map((link) => describeLink(link, themeColor)) } }
      },
    },
    {
      name: 'add_graph_node',
      title: 'Add a node',
      description:
        'Add a node to the nodes graph and return it with its new id. Without a label, it is labelled with the current date and time; without a color, it takes the color set for new nodes.',
      inputSchema: { type: 'object', properties: { label: LABEL_SCHEMA, color: COLOR_SCHEMA, x: COORDINATE_SCHEMA, y: COORDINATE_SCHEMA } },
      execute: (input): ToolResult => {
        const appearance = readAppearance(input)
        if (!appearance.ok) return appearance
        const position = readPosition(input)
        if (!position.ok) return position
        // without a color it takes the one new nodes get, as a double-click would
        const node = nodeCreate({ color: getSettings().defaultNodeColor, ...appearance.value, x: position.value.x ?? 0, y: position.value.y ?? 0 })
        setGraph((current) => ({ ...current, nodes: [...current.nodes, node] }))
        return { ok: true, value: describeNode(node) }
      },
    },
    {
      name: 'update_graph_node',
      title: 'Change or move a node',
      description: "Change a node's label or color, or move it by giving a new x, y or both. Fields left out keep their value.",
      inputSchema: {
        type: 'object',
        properties: { id: NODE_ID_SCHEMA, label: LABEL_SCHEMA, color: COLOR_SCHEMA, x: COORDINATE_SCHEMA, y: COORDINATE_SCHEMA },
        required: ['id'],
      },
      execute: (input): ToolResult => {
        const graph = getGraph()
        const id = readNodeId(graph, input.id, 'id')
        if (!id.ok) return id
        const appearance = readAppearance(input)
        if (!appearance.ok) return appearance
        const position = readPosition(input)
        if (!position.ok) return position

        const node = graph.nodes.find((item) => item.id === id.value)
        const x = position.value.x ?? node?.x ?? 0
        const y = position.value.y ?? node?.y ?? 0
        setGraph((current) => forceGraphMoveNode(nodePatch(current, id.value, appearance.value), id.value, { x, y }))
        return { ok: true, value: describeNode({ ...node, ...appearance.value, id: id.value, x, y }) }
      },
    },
    {
      name: 'delete_graph_node',
      title: 'Delete a node',
      description: 'Delete a node and every link attached to it.',
      inputSchema: { type: 'object', properties: { id: NODE_ID_SCHEMA }, required: ['id'] },
      annotations: { consequentialHint: true },
      execute: (input): ToolResult => {
        const id = readNodeId(getGraph(), input.id, 'id')
        if (!id.ok) return id
        setGraph((current) => nodeRemove(current, id.value))
        return { ok: true, value: { deleted: id.value } }
      },
    },
    {
      name: 'add_graph_link',
      title: 'Link two nodes',
      description:
        'Link one node to another. Two nodes hold at most one link in each direction, so a link running the same way is overwritten. ' +
        'Curve and animation default to the settings for new links.',
      inputSchema: { type: 'object', properties: { ...LINK_ENDS_SCHEMA, ...LINK_PATCH_SCHEMA }, required: ['source', 'target'] },
      execute: (input): ToolResult => {
        const graph = getGraph()
        const source = readNodeId(graph, input.source, 'source')
        if (!source.ok) return source
        const target = readNodeId(graph, input.target, 'target')
        if (!target.ok) return target
        if (source.value === target.value) return { ok: false, error: 'A node cannot link to itself.' }
        const patch = readLinkPatch(input)
        if (!patch.ok) return patch

        const ends = { source: source.value, target: target.value }
        const link = { ...linkCreate(ends, getSettings()), ...patch.value }
        setGraph((current) => linkSet(current, link))
        return { ok: true, value: { link: describeLink(link, getLinkThemeColor()), overwritten: linkFindIndex(graph, ends) !== -1 } }
      },
    },
    {
      name: 'update_graph_link',
      title: 'Change a link',
      description: 'Change the label, color, curve or animation of the link running from source to target. Fields left out keep their value.',
      inputSchema: { type: 'object', properties: { ...LINK_ENDS_SCHEMA, ...LINK_PATCH_SCHEMA }, required: ['source', 'target'] },
      execute: (input): ToolResult => {
        const graph = getGraph()
        const link = readLink(graph, input)
        if (!link.ok) return link
        const patch = readLinkPatch(input)
        if (!patch.ok) return patch

        const { ends } = link.value
        // Find the link again inside the update, in case another change moved it since the graph was read
        setGraph((current) => linkUpdate(current, linkFindIndex(current, ends), (item) => ({ ...item, ...patch.value })))
        const updated = { ...graph.links[link.value.index], ...ends, ...patch.value }
        return { ok: true, value: describeLink(updated, getLinkThemeColor()) }
      },
    },
    {
      name: 'reverse_graph_link',
      title: 'Reverse a link',
      description: 'Make the link from source to target point the other way, overwriting any link already running that way.',
      inputSchema: { type: 'object', properties: LINK_ENDS_SCHEMA, required: ['source', 'target'] },
      execute: (input): ToolResult => {
        const graph = getGraph()
        const link = readLink(graph, input)
        if (!link.ok) return link

        const { source, target } = link.value.ends
        setGraph((current) => linkReverse(current, linkFindIndex(current, { source, target })))
        const reversed = { ...graph.links[link.value.index], source: target, target: source }
        return {
          ok: true,
          value: { link: describeLink(reversed, getLinkThemeColor()), overwritten: linkFindIndex(graph, { source: target, target: source }) !== -1 },
        }
      },
    },
    {
      name: 'delete_graph_link',
      title: 'Delete a link',
      description: 'Delete the link running from source to target.',
      inputSchema: { type: 'object', properties: LINK_ENDS_SCHEMA, required: ['source', 'target'] },
      annotations: { consequentialHint: true },
      execute: (input): ToolResult => {
        const link = readLink(getGraph(), input)
        if (!link.ok) return link
        const { ends } = link.value
        setGraph((current) => linkRemove(current, linkFindIndex(current, ends)))
        return { ok: true, value: { deleted: ends } }
      },
    },
  ]
}

import { describe, expect, test } from 'bun:test'
import type { JsonObject } from '@practic/bui/lib'
import type { ForceGraphCoords3DRes } from '@/layout/coords'
import { NODES_GRAPH_DEFAULT_SETTINGS } from './nodes-graph-data'
import { nodesGraphCreateTools } from './nodes-graph-tools'

/**
 * The tools over a graph held in a variable, as the editor holds it in state, and a way to call one by name.
 *
 * @param initial - The graph the tools start from.
 */
function toolsOver(initial: ForceGraphCoords3DRes) {
  let graph = initial
  const tools = nodesGraphCreateTools({
    getGraph: () => graph,
    setGraph: (next) => {
      graph = typeof next === 'function' ? next(graph) : next
    },
    getSettings: () => ({ ...NODES_GRAPH_DEFAULT_SETTINGS, defaultNodeColor: '#123456' }),
    getLinkThemeColor: () => '#ffffff',
  })

  /**
   * Call a tool as an agent would.
   *
   * @param name - Tool name.
   * @param input - Its arguments.
   */
  const call = async (name: string, input: JsonObject = {}) => {
    const tool = tools.find((item) => item.name === name)
    if (!tool) throw new Error(`no tool ${name}`)
    return tool.execute(input, { signal: new AbortController().signal })
  }

  return { call, graph: () => graph, names: tools.map((tool) => tool.name) }
}

const twoNodes = (): ForceGraphCoords3DRes => ({
  nodes: [
    { id: 'a', label: 'A', color: '#111111', x: 0, y: 0 },
    { id: 'b', label: 'B', color: '#222222', x: 3, y: 0 },
  ],
  links: [],
})

describe('nodes graph tools', () => {
  test('they cover reading, nodes and links', () => {
    expect(toolsOver(twoNodes()).names).toEqual([
      'get_nodes_graph',
      'add_graph_node',
      'update_graph_node',
      'delete_graph_node',
      'add_graph_link',
      'update_graph_link',
      'reverse_graph_link',
      'delete_graph_link',
    ])
  })

  test('a node added without a color takes the color for new nodes', async () => {
    const tools = toolsOver(twoNodes())
    expect(await tools.call('add_graph_node', { label: 'C', x: 6, y: 1 })).toMatchObject({
      ok: true,
      value: { label: 'C', color: '#123456', x: 6, y: 1 },
    })
    expect(tools.graph().nodes).toHaveLength(3)
  })

  test('updating a node keeps the fields left out', async () => {
    const tools = toolsOver(twoNodes())
    await tools.call('update_graph_node', { id: 'b', y: 5 })
    expect(tools.graph().nodes[1]).toMatchObject({ id: 'b', label: 'B', color: '#222222', x: 3, y: 5 })
  })

  test('links follow the editor’s rules: one per direction, never to itself', async () => {
    const tools = toolsOver(twoNodes())
    expect(await tools.call('add_graph_link', { source: 'a', target: 'b', label: 'first' })).toMatchObject({
      ok: true,
      value: { overwritten: false },
    })
    expect(await tools.call('add_graph_link', { source: 'a', target: 'b', label: 'again' })).toMatchObject({ ok: true, value: { overwritten: true } })
    expect(tools.graph().links.map((link) => link.label)).toEqual(['again'])
    expect(await tools.call('add_graph_link', { source: 'a', target: 'a' })).toEqual({ ok: false, error: 'A node cannot link to itself.' })
    expect(await tools.call('add_graph_link', { source: 'a', target: 'b', curve: 'wavy' })).toMatchObject({ ok: false })
  })

  test('a link is changed, reversed and deleted by its ends', async () => {
    const tools = toolsOver(twoNodes())
    await tools.call('add_graph_link', { source: 'a', target: 'b' })
    await tools.call('update_graph_link', { source: 'a', target: 'b', animation: 'pulse' })
    expect(tools.graph().links[0]).toMatchObject({ source: 'a', target: 'b', animation: 'pulse' })
    await tools.call('reverse_graph_link', { source: 'a', target: 'b' })
    expect(tools.graph().links[0]).toMatchObject({ source: 'b', target: 'a', animation: 'pulse' })
    await tools.call('delete_graph_link', { source: 'b', target: 'a' })
    expect(tools.graph().links).toEqual([])
  })

  test('deleting a node deletes its links, and unknown ids are refused without changing anything', async () => {
    const tools = toolsOver(twoNodes())
    await tools.call('add_graph_link', { source: 'a', target: 'b' })
    expect(await tools.call('delete_graph_node', { id: 'z' })).toMatchObject({ ok: false })
    expect(tools.graph().nodes).toHaveLength(2)
    await tools.call('delete_graph_node', { id: 'a' })
    expect(tools.graph()).toEqual({ nodes: [{ id: 'b', label: 'B', color: '#222222', x: 3, y: 0 }], links: [] })
  })
})

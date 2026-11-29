import { describe, expect, test } from 'bun:test'
import type { ForceGraphCoords3DRes } from '@/layout/coords'
import {
  graphFileNode,
  graphFileRead,
  isHexColor,
  labelRead,
  LABEL_MAX_LENGTH,
  linkCreate,
  linkFindIndex,
  linkGetAnimation,
  linkGetColor,
  linkGetCurve,
  linkGetEnds,
  linkGetLabel,
  linkReadEndId,
  linkRemove,
  linkReverse,
  linkSet,
  linkUpdate,
  NODE_DEFAULT_COLOR,
  nodeCreate,
  nodeGetColor,
  nodeGetLabel,
  nodePatch,
  nodeRemove,
  nodesGraphValidate,
  nodesMove,
  nodesRemove,
  NODES_GRAPH_DEFAULT_SETTINGS,
} from './nodes-graph-data'

const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}'

/** A graph of three nodes in a row, linked a → b and b → c. */
const graph = (): ForceGraphCoords3DRes => ({
  nodes: [
    { id: 'a', label: 'A', color: '#111111', x: 0, y: 0 },
    { id: 'b', label: 'B', color: '#222222', x: 3, y: 0 },
    { id: 'c', label: 'C', color: '#333333', x: 6, y: 0 },
  ],
  links: [
    { id: 'ab', source: 'a', target: 'b', label: 'first' },
    { id: 'bc', source: 'b', target: 'c' },
  ],
})

describe('creating', () => {
  test('a node gets a fresh node id, the default color, and a label unless given', () => {
    const first = nodeCreate({ x: 1, y: 2 })
    const second = nodeCreate({ x: 1, y: 2, label: 'Named', color: '#abcdef' })
    expect(first.id).toMatch(new RegExp(`^node#${uuid}$`))
    expect(second.id).not.toBe(first.id)
    expect(first).toMatchObject({ x: 1, y: 2, color: NODE_DEFAULT_COLOR })
    expect(typeof first.label).toBe('string')
    expect(second).toMatchObject({ label: 'Named', color: '#abcdef' })
  })

  test('a link takes the settings for new links, and a color only when one is set', () => {
    const plain = linkCreate({ source: 'a', target: 'b' }, NODES_GRAPH_DEFAULT_SETTINGS)
    const colored = linkCreate({ source: 'a', target: 'b' }, { ...NODES_GRAPH_DEFAULT_SETTINGS, defaultLinkColor: '#ff0000' })
    expect(plain.id).toMatch(new RegExp(`^link#${uuid}$`))
    expect(plain).toMatchObject({ source: 'a', target: 'b', curve: 'quadratic', animation: 'flow' })
    expect('color' in plain).toBe(false)
    expect(colored.color).toBe('#ff0000')
  })
})

describe('changing nodes', () => {
  test('a patch changes only the node named, and leaves the input as it was', () => {
    const before = graph()
    const after = nodePatch(before, 'b', { label: 'Bee' })
    expect(after.nodes.map((node) => node.label)).toEqual(['A', 'Bee', 'C'])
    expect(before.nodes[1]?.label).toBe('B')
  })

  test('removing nodes removes every link attached to them', () => {
    expect(nodeRemove(graph(), 'b')).toEqual({ nodes: graph().nodes.filter((node) => node.id !== 'b'), links: [] })
    const removed = nodesRemove(graph(), ['c'])
    expect(removed.nodes.map((node) => node.id)).toEqual(['a', 'b'])
    expect(removed.links.map((link) => link.id)).toEqual(['ab'])
  })

  test('moving several nodes shifts them by the same offset, and ignores unknown ids', () => {
    const moved = nodesMove(graph(), ['a', 'c', 'missing'], { x: 1, y: -2 })
    expect(moved.nodes.map(({ x, y }) => [x, y])).toEqual([
      [1, -2],
      [3, 0],
      [7, -2],
    ])
  })
})

describe('changing links', () => {
  test('a link is found by its direction', () => {
    expect(linkFindIndex(graph(), { source: 'b', target: 'c' })).toBe(1)
    expect(linkFindIndex(graph(), { source: 'c', target: 'b' })).toBe(-1)
    expect(linkGetEnds({ source: { id: 'a' }, target: 'b' })).toEqual({ source: 'a', target: 'b' })
  })

  test('setting a link overwrites the one running the same way, in its place, and appends a new direction', () => {
    const overwritten = linkSet(graph(), { id: 'new', source: 'a', target: 'b' })
    expect(overwritten.links.map((link) => link.id)).toEqual(['new', 'bc'])
    const added = linkSet(graph(), { id: 'ca', source: 'c', target: 'a' })
    expect(added.links.map((link) => link.id)).toEqual(['ab', 'bc', 'ca'])
  })

  test('a link is removed and updated by its index', () => {
    expect(linkRemove(graph(), 0).links.map((link) => link.id)).toEqual(['bc'])
    expect(linkUpdate(graph(), 1, (link) => ({ ...link, label: 'second' })).links[1]?.label).toBe('second')
  })

  test('reversing keeps the link where it was, and overwrites a link already running the other way', () => {
    const reversed = linkReverse(graph(), 0)
    expect(
      reversed.links.map((link) => {
        const { source, target } = linkGetEnds(link)
        return `${link.id}:${source}>${target}`
      }),
    ).toEqual(['ab:b>a', 'bc:b>c'])
    const both = linkSet(graph(), { id: 'ba', source: 'b', target: 'a' })
    expect(linkReverse(both, 0).links.map((link) => link.id)).toEqual(['bc', 'ab'])
    expect(linkReverse(graph(), 9)).toEqual(graph())
  })
})

describe('reading', () => {
  test('missing fields read as their defaults', () => {
    expect(nodeGetLabel({ id: 'x' })).toBe('x')
    expect(nodeGetColor({ id: 'x' })).toBe(NODE_DEFAULT_COLOR)
    expect(linkGetLabel({ source: 'a', target: 'b' })).toBe('')
    expect(linkGetColor({ source: 'a', target: 'b' }, '#ffffff')).toBe('#ffffff')
    expect(linkGetCurve({ source: 'a', target: 'b', curve: 'wavy' })).toBe(NODES_GRAPH_DEFAULT_SETTINGS.defaultCurve)
    expect(linkGetAnimation({ source: 'a', target: 'b', animation: 'pulse' })).toBe('pulse')
  })

  test('file values are read strictly', () => {
    expect(linkReadEndId('a')).toBe('a')
    expect(linkReadEndId({ id: 'a' })).toBe('a')
    expect(linkReadEndId(3)).toBeUndefined()
    expect(labelRead(undefined, 'fallback')).toBe('fallback')
    expect(labelRead('x'.repeat(LABEL_MAX_LENGTH + 1), '')).toBeUndefined()
    expect(isHexColor('#A0b1C2')).toBe(true)
    expect(isHexColor('#abc')).toBe(false)
  })
})

describe('graph files', () => {
  test('a file needs nodes and links arrays, and keeps its other fields', () => {
    expect(graphFileRead({ nodes: [] })).toEqual({ ok: false, error: 'Expected an object with "nodes" and "links" arrays.' })
    expect(graphFileRead({ nodes: [], links: [], label: 'kept' })).toEqual({ ok: true, value: { nodes: [], links: [], label: 'kept' } })
  })

  test('a node needs a non-empty id, unique when the ids so far are given', () => {
    expect(graphFileNode({ id: '' }, 0)).toEqual({ ok: false, error: 'Node 1 needs a non-empty string "id".' })
    expect(graphFileNode({ id: 'a' }, 1, new Set(['a']))).toEqual({ ok: false, error: 'Node id "a" is used more than once.' })
    expect(graphFileNode({ id: 'a', x: 1 }, 1)).toEqual({ ok: true, value: { node: { id: 'a', x: 1 }, name: 'Node 2' } })
  })

  test('nodes graph content loads with its defaults filled in', () => {
    const loaded = nodesGraphValidate({
      nodes: [
        { id: 'a', x: 0, y: 0 },
        { id: 'b', x: 1, y: 1, color: '#00ff00' },
      ],
      links: [{ source: 'a', target: { id: 'b' } }],
    })
    expect(loaded).toEqual({
      ok: true,
      value: {
        nodes: [
          { id: 'a', label: 'a', color: NODE_DEFAULT_COLOR, x: 0, y: 0 },
          { id: 'b', label: 'b', color: '#00ff00', x: 1, y: 1 },
        ],
        links: [{ id: undefined, source: 'a', target: 'b', label: '', color: undefined, curve: undefined, animation: undefined }],
      },
    })
  })

  test('nodes graph content refuses what would render wrong, naming the item', () => {
    const nodes = [
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 1, y: 1 },
    ]
    const refused = (value: Parameters<typeof nodesGraphValidate>[0]) => {
      const result = nodesGraphValidate(value)
      return result.ok ? 'accepted' : result.error
    }
    expect(refused({ nodes: [{ id: 'a', x: 0 }], links: [] })).toBe('Node 1 needs numeric "x" and "y" coordinates.')
    expect(refused({ nodes: [{ id: 'a', x: 0, y: 0, color: 'red' }], links: [] })).toBe('Node 1 "color" must be a hex color such as #204090.')
    expect(refused({ nodes, links: [{ source: 'a', target: 'z' }] })).toBe('Link 1 must connect two existing node ids.')
    expect(refused({ nodes, links: [{ source: 'a', target: 'a' }] })).toBe('Link 1 connects a node to itself.')
    expect(
      refused({
        nodes,
        links: [
          { source: 'a', target: 'b' },
          { source: 'a', target: 'b' },
        ],
      }),
    ).toBe('Link 2 repeats a link from "a" to "b"; two nodes hold at most one link in each direction.')
    expect(refused({ nodes, links: [{ source: 'a', target: 'b', curve: 'wavy' }] })).toBe('Link 1 has an unknown "curve".')
  })
})

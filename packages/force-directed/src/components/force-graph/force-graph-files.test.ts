import { describe, expect, test } from 'bun:test'
import type { PersistValue } from '@practic/bui/persist'
import { FORCE_GRAPH_GEOMETRY_TYPES, forceGraphGetGenerationId, forceGraphValidateFile } from './force-graph-generations'
import { forceGraphValidateJson } from './force-graph-json'

/**
 * Why a validator refused a value, or `accepted`.
 *
 * @param validate - The validator.
 * @param value - File content.
 */
const refusal = (validate: (value: PersistValue) => { ok: true } | { ok: false; error: string }, value: PersistValue) => {
  const result = validate(value)
  return result.ok ? 'accepted' : result.error
}

const nodes = [
  { id: 'a', x: 0, y: 0, z: 0 },
  { id: 'b', x: 1, y: 2, z: 3, label: 'B' },
]

describe('force graph files', () => {
  test('a generated graph is named by its node count and link distance', () => {
    expect(forceGraphGetGenerationId(150, 30)).toBe('150-30')
    expect(FORCE_GRAPH_GEOMETRY_TYPES).toEqual(['box', 'sphere', 'tetrahedron'])
  })

  test('a file loads with its defaults, its links stored with their ends’ coordinates', () => {
    const result = forceGraphValidateFile({ distance: 30, nodes, links: [{ source: 'a', target: { id: 'b' } }] })
    expect(result).toMatchObject({ ok: true, value: { label: 'Imported', distance: 30, geometry: 'sphere' } })
    if (!result.ok) return
    expect(result.value.nodes.map((node) => node.label)).toEqual([undefined, 'B'])
    expect(result.value.links[0]).toMatchObject({ source: { id: 'a', x: 0, y: 0, z: 0 }, target: { id: 'b', x: 1, y: 2, z: 3 } })
  })

  test('a file is refused, naming why, when it would render wrong', () => {
    expect(refusal(forceGraphValidateFile, { nodes: [nodes[0] ?? {}], links: [], distance: 30 })).toBe('A graph needs between 2 and 100000 nodes.')
    expect(refusal(forceGraphValidateFile, { nodes, links: [], distance: 0 })).toBe('"distance" must be a number between 1 and 1000.')
    expect(refusal(forceGraphValidateFile, { nodes, links: [], distance: 30, geometry: 'cube' })).toBe(
      '"geometry" must be one of: box, sphere, tetrahedron.',
    )
    expect(refusal(forceGraphValidateFile, { nodes: [nodes[0] ?? {}, { id: 'a', x: 0, y: 0, z: 0 }], links: [], distance: 30 })).toBe(
      'Node id "a" is used more than once.',
    )
    expect(refusal(forceGraphValidateFile, { nodes: [{ id: 'a', x: 0, y: 0 }, nodes[1] ?? {}], links: [], distance: 30 })).toBe(
      'Node 1 needs numeric "x", "y" and "z" coordinates.',
    )
    expect(refusal(forceGraphValidateFile, { nodes, links: [{ source: 'a', target: 'z' }], distance: 30 })).toBe(
      'Link 1 must connect two existing node ids.',
    )
  })

  test('layout input keeps every field, and leaves repeated ids and missing ends to the layout', () => {
    const result = forceGraphValidateJson({ nodes: [{ id: 'a', weight: 2 }, { id: 'a' }], links: [{ source: 'a', target: 'missing', kind: 'x' }] })
    expect(result).toMatchObject({
      ok: true,
      value: { nodes: [{ id: 'a', weight: 2 }, { id: 'a' }], links: [{ source: 'a', target: 'missing', kind: 'x' }] },
    })
    expect(refusal(forceGraphValidateJson, { nodes: [{ id: 'a', x: 'left' }], links: [] })).toBe('Node 1 coordinates must be numbers.')
    expect(refusal(forceGraphValidateJson, { nodes: [{ id: 'a' }], links: [{ source: 'a' }] })).toBe(
      'Link 1 needs a "source" and a "target" node id.',
    )
    expect(refusal(forceGraphValidateJson, { nodes: {}, links: [] })).toBe('Expected an object with "nodes" and "links" arrays.')
  })
})

import { describe, expect, spyOn, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { persistReadDocument } from '@practic/persist/core'
import packageJson from '../../../package.json' with { type: 'json' }
import { forceGraphGenerationsFormat } from './force-graph-generations'
import values from './fixtures/values.json' with { type: 'json' }
import {
  forceGraphCoordsFormat,
  forceGraphViewFormat,
  nodesGraphRegistryFormat,
  nodesGraphSettingsFormat,
  nodesGraphViewFormat,
} from './stored-formats'

// Every value the graphs store, as each release stored it: one stored document per release in `fixtures/`, each value
// under its own name, which every later release must still read to the values in `fixtures/values.json`. A release that changes
// a value's shape adds its own file.

/** Each stored value's format, by the name the fixtures give it. */
const formats = {
  generations: forceGraphGenerationsFormat,
  forceGraph: forceGraphCoordsFormat,
  forceGraphView: forceGraphViewFormat,
  nodesGraphRegistry: nodesGraphRegistryFormat,
  nodesGraph: forceGraphCoordsFormat,
  nodesGraphSettings: nodesGraphSettingsFormat,
  nodesGraphView: nodesGraphViewFormat,
} as const

const fixturesRoot = path.join(import.meta.dirname, 'fixtures')
const releases = readdirSync(fixturesRoot).filter((file) => /^\d+\.\d+\.\d+\.json$/.test(file))

describe('the values the graphs store', () => {
  test('have a fixture for this release, holding every value', () => {
    expect(releases).toContain(`${packageJson.version}.json`)
    expect(Object.keys(values).sort()).toEqual(Object.keys(formats).sort())
  })

  for (const file of releases) {
    // one stored document per release, each value under its own name
    const stored = persistReadDocument(readFileSync(path.join(fixturesRoot, file), 'utf8'))
    for (const [name, format] of Object.entries(formats)) {
      test(`${name}, stored by ${path.basename(file, '.json')}, reads as this release shows it`, () => {
        const value = stored[name]
        expect(value).toBeDefined()
        // compared as plain data: the samples are JSON, typed more loosely than the values they stand for
        const read: object | undefined = value === undefined ? undefined : format.decode(value)
        expect(read).toEqual(values[name as keyof typeof values])
      })
    }
  }

  test('that this release cannot read are refused, so they show as their initial values', () => {
    expect(forceGraphCoordsFormat.decode({ nodes: [{ id: 'node#a', x: 'far', y: 0 }], links: [] })).toBeUndefined()
    expect(forceGraphCoordsFormat.decode({ nodes: [], links: [{ source: 'node#a' }] })).toBeUndefined()
    expect(forceGraphViewFormat.decode({ ...values.forceGraphView, camera: 'fisheye' })).toBeUndefined()
    expect(nodesGraphViewFormat.decode({ x: 0, y: 0, zoom: 0 })).toBeUndefined()
    expect(nodesGraphSettingsFormat.decode({ defaultCurve: 'zigzag', defaultAnimation: 'none' })).toBeUndefined()
    expect(nodesGraphRegistryFormat.decode({ activeId: 'a', graphs: [] })).toBeUndefined()
    expect(
      forceGraphGenerationsFormat.decode({ activeId: 'a', generations: [{ id: 'bad', count: 1, distance: 30, label: '', geometry: 'sphere' }] }),
    ).toBeUndefined()
  })

  test('drop what they cannot show where the rest still reads: a list entry, a color, an active id', () => {
    const generations: object | undefined = forceGraphGenerationsFormat.decode({
      activeId: 'gone',
      generations: [{ id: 'x', count: 10, distance: 30, label: 'Ok', geometry: 'cone' }, ...values.generations.generations],
    })
    expect(generations).toEqual({ activeId: '200-30', generations: values.generations.generations })
    expect(nodesGraphSettingsFormat.decode({ defaultCurve: 'step', defaultAnimation: 'none', defaultNodeColor: 'red' })).toEqual({
      defaultCurve: 'step',
      defaultAnimation: 'none',
    })
  })

  test('from a newer release are left alone, read as their initial values, and said once', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(nodesGraphViewFormat.decode({ $persistFormat: nodesGraphViewFormat.version + 1, value: values.nodesGraphView })).toBeUndefined()
    expect(nodesGraphViewFormat.decode({ $persistFormat: nodesGraphViewFormat.version + 1, value: values.nodesGraphView })).toBeUndefined()
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })
})

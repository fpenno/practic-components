import { describe, expect, spyOn, test } from 'bun:test'
import type { PersistLayer } from './document'
import { persistCreateMemoryKeyStore } from './state'

/** A layer of its own, told apart from the fallback by identity. */
const layer: PersistLayer = { getStore: () => persistCreateMemoryKeyStore() }

describe('the layer registry', () => {
  test('two copies of the module share one layer, and the second warns once', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined)
    // each query loads the module afresh, as a second installed version or a second bundle would
    const first = await import('@/core/registry?copy=first')
    const second = await import('@/core/registry?copy=second')

    first.persistRegisterLayer(layer)
    expect(second.persistGetLayer()).toBe(layer)
    expect(first.persistGetLayer()).toBe(layer)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('loaded more than once')
    warn.mockRestore()
  })

  test('refuses a new layer once one was handed out, but accepts the same one again', async () => {
    const { persistRegisterLayer, persistGetLayer } = await import('@/core/registry?copy=first')
    expect(persistGetLayer()).toBe(layer)
    expect(() => persistRegisterLayer(layer)).not.toThrow()
    expect(() => persistRegisterLayer({ getStore: () => persistCreateMemoryKeyStore() })).toThrow('must run before')
  })
})

import { describe, expect, spyOn, test } from 'bun:test'
import { persistFormat } from './format'
import { persistCreateMemoryKeyStore, persistCreateStateIn } from './state'

type Point = { x: number; y: number }

/** A point stored as `{ x, y }` since version 1, and as `[x, y]` before it had a format. */
const pointFormat = persistFormat<Point>({
  version: 1,
  read: (stored, version) => {
    if (version === 0)
      return Array.isArray(stored) && typeof stored[0] === 'number' && typeof stored[1] === 'number' ? { x: stored[0], y: stored[1] } : undefined
    if (typeof stored !== 'object' || stored === null || Array.isArray(stored) || stored instanceof Map || stored instanceof Set) return undefined
    return 'x' in stored && 'y' in stored && typeof stored.x === 'number' && typeof stored.y === 'number' ? { x: stored.x, y: stored.y } : undefined
  },
})

/**
 * A state of a point in a store of its own, and that store.
 *
 * @param stored - What the store holds under the point's attribute before the state reads it.
 */
const pointState = (stored?: Parameters<typeof pointFormat.decode>[0]) => {
  const store = persistCreateMemoryKeyStore()
  if (stored !== undefined) store.setValue('point', stored)
  return { store, state: persistCreateStateIn(() => store, { attr: 'point', initialValue: { x: 0, y: 0 }, format: pointFormat }) }
}

describe('persistFormat', () => {
  test('stores a value with its version, and reads it back', () => {
    const { store, state } = pointState()
    state.set({ x: 1, y: 2 })
    expect(store.getValues().point).toEqual({ $persistFormat: 1, value: { x: 1, y: 2 } })
    expect(state.get()).toEqual({ x: 1, y: 2 })
  })

  test('reads a value stored before it had a format as version 0, upgrading it', () => {
    expect(pointState([3, 4]).state.get()).toEqual({ x: 3, y: 4 })
  })

  test('reads what it cannot read as the initial value, and an updater starts from it', () => {
    const { state } = pointState('not a point')
    expect(state.get()).toEqual({ x: 0, y: 0 })
    state.set((current) => ({ ...current, x: current.x + 1 }))
    expect(state.get()).toEqual({ x: 1, y: 0 })
  })

  test("leaves a newer release's value unread, as the initial value, and says so once", () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined)
    const newer = { $persistFormat: 2, value: { x: 5, y: 6, z: 7 } }
    expect(pointState(newer).state.get()).toEqual({ x: 0, y: 0 })
    expect(pointState({ $persistFormat: 3, value: [] }).state.get()).toEqual({ x: 0, y: 0 })
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })

  test('reads the same stored object as the same value, as React needs of a snapshot', () => {
    const { state } = pointState({ $persistFormat: 1, value: { x: 1, y: 1 } })
    expect(state.get()).toBe(state.get())
  })

  test('refuses a version that is not a whole number from 1', () => {
    expect(() => persistFormat({ version: 0, read: () => undefined })).toThrow('whole number from 1')
  })
})

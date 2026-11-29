import { beforeEach, describe, expect, mock, test } from 'bun:test'

// IndexedDB stands in as a map whose first read resolves only when the test says so, to set values while it is still
// loading; once it has, reads answer at once, as the writes' check for a newer release's document reads too
const database = new Map<string, string>()
let loaded = false
let finishLoading = () => {}
await mock.module('idb-keyval', () => ({
  get: (key: string) =>
    loaded
      ? Promise.resolve(database.get(key))
      : new Promise<string | undefined>((resolve) => {
          finishLoading = () => {
            loaded = true
            resolve(database.get(key))
          }
        }),
  set: (key: string, value: string) => {
    database.set(key, value)
    return Promise.resolve()
  },
  del: (key: string) => {
    database.delete(key)
    return Promise.resolve()
  },
}))
const { storeGetBase } = await import('./base')
const { persistDocumentVersion, persistReadDocument, persistWriteDocument } = await import('@/core')

describe('IndexedDB stores', () => {
  beforeEach(() => {
    database.clear()
    loaded = false
  })

  test('a value set while IndexedDB loads is kept, and so are the values stored before', async () => {
    database.set('graphs', persistWriteDocument({ stored: 'kept', changed: 'old' }))
    const store = storeGetBase('graphs', 'large-data')

    store.setValue('changed', 'new')
    store.setValue('added', new Date('2026-11-04T09:30:00.000Z'))
    // nothing is written before the stored values are in
    expect(persistReadDocument(database.get('graphs') ?? null)).toEqual({ stored: 'kept', changed: 'old' })

    finishLoading()
    await store.ready()

    const expected = { stored: 'kept', changed: 'new', added: new Date('2026-11-04T09:30:00.000Z') }
    expect(store.getValues()).toEqual(expected)
    expect(persistReadDocument(database.get('graphs') ?? null)).toEqual(expected)
  })

  test('nothing is written when nothing was set while loading', async () => {
    const stored = persistWriteDocument({ stored: 'kept' })
    database.set('quiet', stored)
    const store = storeGetBase('quiet', 'large-data')

    finishLoading()
    await store.ready()

    expect(store.getValues()).toEqual({ stored: 'kept' })
    expect(database.get('quiet')).toBe(stored)
  })

  test('once loaded, every change is written', async () => {
    const store = storeGetBase('later', 'large-data')
    finishLoading()
    await store.ready()

    store.setValue('count', 1)
    await Bun.sleep(0)

    expect(persistReadDocument(database.get('later') ?? null)).toEqual({ count: 1 })
  })

  test("a newer release's document is left as it is", async () => {
    const newer = JSON.stringify({ state: { values: { count: 9 } }, version: persistDocumentVersion + 1 })
    database.set('newer', newer)
    const store = storeGetBase('newer', 'large-data')
    finishLoading()
    await store.ready()

    store.setValue('count', 1)
    await Bun.sleep(0)

    expect(database.get('newer')).toBe(newer)
    expect(store.getValues()).toEqual({ count: 1 })
  })
})

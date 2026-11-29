import { describe, expect, spyOn, test } from 'bun:test'
import { persistDocumentVersion } from './document'
import { persistCreateMemoryKeyStore, persistCreateStateIn } from './state'
import { persistCreateStorageLayer } from './storage-layer'

/**
 * Creates the fallback layer over an empty Web Storage held in memory, so plain functions can be tested without a page.
 */
const createLayer = () => {
  const items = new Map<string, string>()
  const storage: Storage = {
    get length() {
      return items.size
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  }
  const layer = persistCreateStorageLayer(() => storage)
  return { items, getStore: (key: string) => layer.getStore(key) }
}

describe('persisted state outside React', () => {
  test('plain functions read and write the stored value, dates included', () => {
    const { items, getStore } = createLayer()
    const calendar = persistCreateStateIn<Record<string, { title: string; when: Date }>>(getStore, {
      key: 'my-app',
      attr: 'calendar',
      initialValue: {},
    })
    const when = new Date('2026-11-04T09:30:00.000Z')

    expect(calendar.get()).toEqual({})
    calendar.set((current) => ({ ...current, one: { title: 'Stand-up', when } }))

    expect(calendar.get().one?.when).toEqual(when)
    expect(JSON.parse(items.get('my-app') ?? 'null')).toEqual({
      state: { values: { calendar: { one: { title: 'Stand-up', when: { $persist: 'Date', value: '2026-11-04T09:30:00.000Z' } } } } },
      version: 0,
    })
  })

  test('handles on the same key and attribute share the value, and keep the other attributes', () => {
    const { getStore } = createLayer()
    const first = persistCreateStateIn(getStore, { key: 'my-app', attr: 'count', initialValue: 0 })
    const second = persistCreateStateIn(getStore, { key: 'my-app', attr: 'count', initialValue: 0 })
    const other = persistCreateStateIn(getStore, { key: 'my-app', attr: 'name', initialValue: '' })

    other.set('Ada')
    first.set((count) => count + 1)
    second.set((count) => count + 1)

    expect(first.get()).toBe(2)
    expect(other.get()).toBe('Ada')
    expect(getStore('my-app').getValues()).toEqual({ name: 'Ada', count: 2 })
  })

  test('the default key is used when none is given', () => {
    const { items, getStore } = createLayer()
    persistCreateStateIn(getStore, { attr: 'theme', initialValue: 'system' }).set('dark')

    expect([...items.keys()]).toEqual(['practic_bui_default'])
  })

  test('without an attribute, the value stays in memory and storage is never touched', async () => {
    const { items, getStore } = createLayer()
    const draft = persistCreateStateIn(getStore, { key: 'my-app', initialValue: 'empty' })
    let changes = 0
    const stop = draft.subscribe(() => changes++)

    draft.set('typed')
    stop()
    draft.set('again')

    expect(draft.get()).toBe('again')
    expect(changes).toBe(1)
    expect(items.size).toBe(0)
    expect(await draft.ready()).toBeUndefined()
  })

  test('values no layer can store are refused, and nothing is written', () => {
    type Chain = { next?: Chain }
    const { items, getStore } = createLayer()
    const chain = persistCreateStateIn<Chain>(getStore, { key: 'my-app', attr: 'chain', initialValue: {} })
    // well typed, but it contains itself, so it has no stored form
    const looped: Chain = {}
    looped.next = looped

    expect(() => chain.set(looped)).toThrow(/cannot be persisted/)
    expect(items.size).toBe(0)
  })
})

describe('memory key stores', () => {
  test('keep one snapshot until a value changes', () => {
    const store = persistCreateMemoryKeyStore()
    const before = store.getValues()

    expect(store.getValues()).toBe(before)
    store.setValue('a', 1)
    expect(store.getValues()).not.toBe(before)
    expect(store.getValues()).toEqual({ a: 1 })
  })
})

describe('a document stored by a newer release', () => {
  test('is left as it is, and changes stay in memory', () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined)
    const { items, getStore } = createLayer()
    const newer = JSON.stringify({ state: { values: { email: 'newer@example.com' } }, version: persistDocumentVersion + 1 })
    items.set('my-app-newer', newer)
    const email = persistCreateStateIn(getStore, { key: 'my-app-newer', attr: 'email', initialValue: '' })

    email.set('older@example.com')
    email.set('older-again@example.com')
    expect(items.get('my-app-newer')).toBe(newer)
    expect(email.get()).toBe('older-again@example.com')
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })
})

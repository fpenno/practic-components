import { describe, expect, test } from 'bun:test'
import type { ComponentProps } from 'react'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from './overrides'

describe('widgetOverride', () => {
  test('without an override, the own props come back as they are', () => {
    const own = { className: 'grid gap-2', id: 'a' }
    expect(widgetOverride(own)).toBe(own)
  })

  test("the override's props win, and its class adds to the own, later utilities winning", () => {
    expect(
      widgetOverride<ComponentProps<'div'>>({ className: 'grid gap-2', id: 'a', title: 'own' }, { className: 'gap-6 p-4', title: 'theirs' }),
    ).toEqual({
      className: 'grid gap-6 p-4',
      id: 'a',
      title: 'theirs',
    })
  })

  test("styles add up, the override's values winning", () => {
    expect(widgetOverride<ComponentProps<'div'>>({ style: { display: 'flex', gap: 4 } }, { style: { gap: 8, color: 'red' } }).style).toEqual({
      display: 'flex',
      gap: 8,
      color: 'red',
    })
  })

  test('an override with no class or style leaves none behind', () => {
    expect(widgetOverride<ComponentProps<'div'>>({ id: 'a' }, { title: 't' })).toEqual({ id: 'a', title: 't' })
  })
})

describe('WidgetOverrides', () => {
  test('names an entry per element, without children', () => {
    const overrides: WidgetOverrides<{ Body: ComponentProps<'div'> }> = { propsBody: { className: 'p-4' } }
    // @ts-expect-error the content stays the part's
    const withChildren: WidgetOverrides<{ Body: ComponentProps<'div'> }> = { propsBody: { children: 'x' } }
    expect([overrides.propsBody?.className, withChildren]).toBeDefined()
  })
})

describe('widgetOverrideNoChildren', () => {
  test('merges as widgetOverride does, typed from the element props without their children', () => {
    const props = widgetOverrideNoChildren<ComponentProps<'h2'>>(
      { className: 'm-0', style: { gap: 4 } },
      { className: 'text-lg', style: { color: 'red' } },
    )
    expect(props).toEqual({ className: 'm-0 text-lg', style: { gap: 4, color: 'red' } })
    // @ts-expect-error the content stays the part's, so children are not among the props
    widgetOverrideNoChildren<ComponentProps<'h2'>>({ children: 'Title' })
  })
})

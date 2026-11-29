import { describe, expect, test } from 'bun:test'
import { cssValueLoadTypes, cssValueParseDimension, cssValueSplit, type CssValueKind } from './css-value-types'

const types = await cssValueLoadTypes()

describe('getPropertyInfo', () => {
  test('reads the kinds, keywords, ranges, and shape a property accepts', () => {
    expect(types.getPropertyInfo('color')).toMatchObject({ kinds: ['color'], keywords: [], ranges: {}, shape: 'single' })
    expect(types.getPropertyInfo('padding')).toMatchObject({
      kinds: ['length', 'percentage'],
      ranges: { length: { min: 0, max: null } },
      shape: 'sides',
    })
    expect(types.getPropertyInfo('font-weight')).toMatchObject({ kinds: ['number'], ranges: { number: { min: 1, max: 1000 } } })
    // checked separately: Bun's toMatchObject writes asymmetric matchers into the received object, which is cached
    expect(types.getPropertyInfo('z-index')?.kinds).toEqual(['integer'])
    expect(types.getPropertyInfo('z-index')?.keywords).toContain('auto')
  })

  test('expands referenced types into keywords', () => {
    const border = types.getPropertyInfo('border')

    expect(border?.shape).toBe('combination')
    expect(border?.kinds).toContain('length')
    expect(border?.kinds).toContain('color')
    for (const keyword of ['solid', 'dashed', 'thin']) expect(border?.keywords).toContain(keyword)
  })

  test('treats combined keywords as one value', () => {
    expect(types.getPropertyInfo('object-fit')).toMatchObject({
      kinds: [],
      keywords: ['fill', 'none', 'contain', 'cover', 'scale-down'],
      shape: 'single',
    })
  })

  test('recognises lists and composite types', () => {
    expect(types.getPropertyInfo('box-shadow')).toMatchObject({ kinds: ['shadow'], shape: 'list' })
    expect(types.getPropertyInfo('transition-timing-function')).toMatchObject({ kinds: ['easing'], shape: 'list' })
    expect(types.getPropertyInfo('transition-duration')).toMatchObject({ kinds: ['time'], ranges: { time: { min: 0, max: null } } })
  })

  test('knows nothing about custom properties', () => {
    expect(types.getPropertyInfo('--radius')).toBeUndefined()
  })
})

describe('detectValueKind', () => {
  test.each<[string, string, CssValueKind]>([
    ['color', '#fff', 'color'],
    ['color', 'Canvas', 'color'],
    ['color', 'color-mix(in srgb, currentColor 40%, transparent)', 'color'],
    ['--surface', 'oklch(0.6 0.2 30)', 'color'],
    ['padding', '1rem', 'sides'],
    ['padding', '0.25rem 0.75rem', 'sides'],
    ['border-radius', '4px', 'sides'],
    ['border', '1px solid red', 'border'],
    ['outline', '2px dashed currentColor', 'border'],
    ['transition', 'opacity 150ms ease-out', 'transition'],
    ['margin', 'auto', 'keyword'],
    ['transform', 'rotate(45deg) scale(1.2)', 'transform'],
    ['font-family', 'system-ui, sans-serif', 'font-family'],
    ['background-image', 'linear-gradient(red, blue)', 'image'],
    ['border', 'none', 'keyword'],
    ['--radius', '0.25rem', 'length'],
    ['width', '50%', 'percentage'],
    ['opacity', '0.5', 'number'],
    ['z-index', '2', 'integer'],
    ['rotate', '45deg', 'angle'],
    ['transition-duration', '150ms', 'time'],
    ['display', 'flex', 'keyword'],
    ['width', 'inherit', 'keyword'],
    ['color', 'var(--border)', 'var'],
    ['transition-timing-function', 'cubic-bezier(0, 0, 1, 1)', 'easing'],
    ['background-image', 'linear-gradient(red, blue)', 'image'],
    ['box-shadow', '0 2px 8px red', 'shadow'],
    ['--anything', 'hello', 'text'],
  ])('%s: %s is %s', (property, value, kind) => {
    expect(types.detectValueKind(property, value)).toBe(kind)
  })

  test('falls back to what the property accepts when the value is empty', () => {
    expect(types.detectValueKind('color', '')).toBe('color')
    expect(types.detectValueKind('display', '')).toBe('keyword')
    expect(types.detectValueKind('--new', '')).toBe('text')
  })
})

describe('toCssPropertyName', () => {
  test.each([
    ['backgroundColor', 'background-color'],
    ['WebkitAppearance', '-webkit-appearance'],
    ['background-color', 'background-color'],
    ['--radius', '--radius'],
  ])('%s becomes %s', (name, property) => {
    expect(types.toCssPropertyName(name)).toBe(property)
  })
})

describe('getTypeKeywords', () => {
  test('lists a type’s own keywords without following its references', () => {
    const systemColors = types.getTypeKeywords('system-color')

    expect(systemColors).toContain('Canvas')
    expect(systemColors).toContain('CanvasText')
    // deprecated system colours come from the referenced <deprecated-color>
    expect(systemColors).not.toContain('ThreeDFace')
    expect(types.getTypeKeywords('polar-color-space')).toEqual(['hsl', 'hwb', 'lch', 'oklch'])
  })
})

describe('cssValueParseDimension', () => {
  test.each([
    ['0.25rem', { number: 0.25, unit: 'rem' }],
    ['50%', { number: 50, unit: '%' }],
    ['-2', { number: -2, unit: '' }],
    ['1PX', { number: 1, unit: 'px' }],
  ])('%s', (value, dimension) => {
    expect(cssValueParseDimension(value)).toEqual(dimension)
  })

  test('rejects values that are not one dimension', () => {
    expect(cssValueParseDimension('1px 2px')).toBeUndefined()
    expect(cssValueParseDimension('auto')).toBeUndefined()
  })
})

describe('getKindOptions', () => {
  test('offers the composite kind first, then what the syntax accepts', () => {
    expect(types.getKindOptions('padding')).toEqual(['sides', 'length', 'percentage', 'var', 'text'])
    expect(types.getKindOptions('border').slice(0, 1)).toEqual(['border'])
    expect(types.getKindOptions('display')).toEqual(['keyword', 'var', 'text'])
    expect(types.getKindOptions('--custom')).toContain('color')
  })
})

describe('getTypeKeywords with deep', () => {
  test('follows referenced types', () => {
    expect(types.getTypeKeywords('easing-function', true)).toEqual(['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'step-start', 'step-end'])
  })
})

describe('cssValueSplit', () => {
  test('splits outside parentheses only', () => {
    expect(cssValueSplit('0 2px 8px rgb(0 0 0 / 0.3)', ' ')).toEqual(['0', '2px', '8px', 'rgb(0 0 0 / 0.3)'])
    expect(cssValueSplit('0 1px red, inset 0 0 2px rgb(0, 0, 0)', ',')).toEqual(['0 1px red', 'inset 0 0 2px rgb(0, 0, 0)'])
    expect(cssValueSplit('  ', ' ')).toEqual([])
  })
})

describe('function lookups', () => {
  test('lists the functions a type accepts', () => {
    const functions = types.getTypeFunctions('transform-function')

    for (const name of ['rotate', 'scale', 'translate', 'skew', 'matrix']) expect(functions).toContain(name)
  })

  test('lists what a function’s arguments accept', () => {
    expect(types.getFunctionKinds('rotate')).toEqual(['angle'])
    expect(types.getFunctionKinds('scale')).toEqual(['number', 'percentage'])
    expect(types.getFunctionKinds('translate')).toEqual(['length', 'percentage'])
  })

  test('lists generic font families', () => {
    for (const family of ['serif', 'sans-serif', 'monospace', 'system-ui'])
      expect(types.getTypeKeywords('generic-font-family', true)).toContain(family)
  })
})

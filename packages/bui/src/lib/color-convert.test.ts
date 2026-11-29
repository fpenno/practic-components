import { describe, expect, test } from 'bun:test'
import {
  colorContrast,
  colorDetectNotation,
  colorFormat,
  colorHexPattern,
  colorLuminance,
  colorParseHex,
  colorToHue,
  colorToLinear,
  type ColorNotation,
} from './color-convert'
import { numberFormat } from './number'

const red = { r: 255, g: 0, b: 0, a: 1 }

describe('colorToHue', () => {
  test.each([
    [red, 0],
    [{ r: 0, g: 255, b: 0, a: 1 }, 120],
    [{ r: 0, g: 0, b: 255, a: 1 }, 240],
    [{ r: 255, g: 0, b: 255, a: 1 }, 300],
    [{ r: 128, g: 128, b: 128, a: 1 }, 0],
  ])('reads the hue of %o as %d', (rgba, hue) => {
    expect(colorToHue(rgba)).toBe(hue)
  })
})

describe('colorToLinear', () => {
  test('keeps black and white, and darkens the middle to linear light', () => {
    expect(colorToLinear(0)).toBe(0)
    expect(colorToLinear(255)).toBe(1)
    expect(numberFormat(colorToLinear(128), 4)).toBe('0.2159')
  })
})

describe('colorHexPattern', () => {
  test.each([
    ['#abc', true],
    ['#abcd', true],
    ['#aabbcc', true],
    ['#aabbccdd', true],
    ['#abcde', false],
    ['abc', false],
  ])('%s matches: %p', (value, matches) => {
    expect(colorHexPattern.test(value)).toBe(matches)
  })
})

describe('numberFormat', () => {
  test('rounds and drops floating point noise and trailing zeros', () => {
    expect(numberFormat(0.1 + 0.2, 4)).toBe('0.3')
    expect(numberFormat(1.5, 2)).toBe('1.5')
    expect(numberFormat(2.345, 1)).toBe('2.3')
  })
})

describe('colorFormat', () => {
  test.each<[ColorNotation, string]>([
    ['hex', '#ff0000'],
    ['rgb', 'rgb(255 0 0)'],
    ['hsl', 'hsl(0 100% 50%)'],
    ['hwb', 'hwb(0 0% 0%)'],
    // CSS Color 4 gives oklab(0.62796 0.22486 0.12585) and oklch(0.62796 0.25768 29.23) for red
    ['oklab', 'oklab(0.628 0.225 0.126)'],
    ['oklch', 'oklch(0.628 0.258 29.2)'],
  ])('writes red as %s', (notation, expected) => {
    expect(colorFormat(red, notation)).toBe(expected)
  })

  test('adds alpha only when the colour is not opaque', () => {
    expect(colorFormat({ ...red, a: 0.5 }, 'hex')).toBe('#ff000080')
    expect(colorFormat({ ...red, a: 0.5 }, 'oklch')).toBe('oklch(0.628 0.258 29.2 / 0.5)')
  })

  test('writes greys without a hue', () => {
    expect(colorFormat({ r: 255, g: 255, b: 255, a: 1 }, 'oklch')).toBe('oklch(1 0 0)')
    expect(colorFormat({ r: 128, g: 128, b: 128, a: 1 }, 'hsl')).toBe('hsl(0 0% 50.2%)')
  })
})

describe('colorDetectNotation', () => {
  test.each<[string, ColorNotation | undefined]>([
    ['#fff', 'hex'],
    ['rgba(0, 0, 0, 0.5)', 'rgb'],
    ['hsl(120 50% 50%)', 'hsl'],
    ['oklch(0.6 0.2 30)', 'oklch'],
    ['red', undefined],
    ['color-mix(in srgb, red, blue)', undefined],
  ])('%s', (value, notation) => {
    expect(colorDetectNotation(value)).toBe(notation)
  })
})

describe('colorParseHex', () => {
  test('reads the short and long forms, with and without alpha', () => {
    expect(colorParseHex('#f00')).toEqual(red)
    expect(colorParseHex('#FF0000')).toEqual(red)
    expect(colorParseHex('#ff000080')).toEqual({ ...red, a: 128 / 255 })
    expect(colorParseHex('#f008')).toEqual({ ...red, a: 136 / 255 })
  })

  test('reads nothing from text that is not a hex colour', () => {
    expect(colorParseHex('red')).toBeUndefined()
    expect(colorParseHex('#12345')).toBeUndefined()
  })
})

describe('colorContrast', () => {
  const white = { r: 255, g: 255, b: 255, a: 1 }
  const black = { r: 0, g: 0, b: 0, a: 1 }

  test('measures luminance from black to white', () => {
    expect(colorLuminance(black)).toBe(0)
    expect(colorLuminance(white)).toBe(1)
  })

  test('gives the ratios WCAG publishes, in either order', () => {
    expect(colorContrast(black, white)).toBe(21)
    expect(colorContrast(white, black)).toBe(21)
    expect(colorContrast(white, white)).toBe(1)
    // the grey WCAG's examples name as the lightest that still reads at 4.5:1 on white
    expect(colorContrast({ r: 118, g: 118, b: 118, a: 1 }, white)).toBeCloseTo(4.54, 2)
  })
})

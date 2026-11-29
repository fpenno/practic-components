/// <reference types="react-syntax-highlighter" />
import { describe, expect, test } from 'bun:test'
import { vs } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { colorContrast, colorParseHex } from '@/lib/color-convert'
import { highlightBackgrounds, highlightThemes } from './markdown-highlight'

/**
 * The lowest contrast any token colour of a style has on a background.
 *
 * @param style - Prism style, CSS properties by selector.
 * @param background - The code block's background.
 */
const lowestContrast = (style: typeof vs, background: (typeof highlightBackgrounds)['light']) =>
  Math.min(
    ...Object.values(style).flatMap((rules) => {
      const color = typeof rules.color === 'string' ? colorParseHex(rules.color) : undefined
      return color ? [colorContrast(color, background)] : []
    }),
  )

describe('the code highlight colours', () => {
  test("Prism's own light style falls short of WCAG AA on the block, which is why it is adjusted", () => {
    expect(lowestContrast(vs, highlightBackgrounds.light)).toBeLessThan(4.5)
  })

  test('read at 4.5:1 or more on the code block, in light and dark mode', () => {
    expect(lowestContrast(highlightThemes.light, highlightBackgrounds.light)).toBeGreaterThanOrEqual(4.5)
    expect(lowestContrast(highlightThemes.dark, highlightBackgrounds.dark)).toBeGreaterThanOrEqual(4.5)
  })

  test('keep the colours that already read', () => {
    // Visual Studio's keyword blue reads on the light block as it is
    expect(highlightThemes.light.keyword?.color).toBe(vs.keyword?.color)
  })
})

import { numberFormat } from './number'

/** An sRGB colour: red, green, and blue from 0 to 255, alpha from 0 to 1. */
export type Rgba = { r: number; g: number; b: number; a: number }

/** Notations a picked colour can be written in. */
export const colorNotations = ['hex', 'rgb', 'hsl', 'hwb', 'oklab', 'oklch'] as const

export type ColorNotation = (typeof colorNotations)[number]

/** Matches a hex colour in any of its lengths: `#rgb`, `#rgba`, `#rrggbb` and `#rrggbbaa`. */
export const colorHexPattern = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i

/**
 * Converts an sRGB channel from 0 to 255 to linear light, as CSS Color 4 defines.
 *
 * @param channel - Gamma-encoded channel.
 */
export const colorToLinear = (channel: number) => {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/**
 * Reads a hex colour, as `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`.
 *
 * @param value - Text to read.
 * @returns The colour, or nothing when the text is not a hex colour.
 */
export const colorParseHex = (value: string): Rgba | undefined => {
  if (!colorHexPattern.test(value)) return undefined
  const digits = value.slice(1)
  const full = digits.length <= 4 ? [...digits].map((digit) => digit + digit).join('') : digits
  /**
   * One channel's two digits, from 0 to 255.
   *
   * @param index - The channel's place: red, green, blue, then alpha.
   */
  const channel = (index: number) => parseInt(full.slice(index * 2, index * 2 + 2), 16)
  return { r: channel(0), g: channel(1), b: channel(2), a: full.length === 8 ? channel(3) / 255 : 1 }
}

/**
 * The relative luminance of an sRGB colour, from 0 for black to 1 for white, as WCAG measures it for contrast.
 *
 * @param rgba - Colour to measure; its alpha is ignored.
 */
export const colorLuminance = ({ r, g, b }: Rgba) => 0.2126 * colorToLinear(r) + 0.7152 * colorToLinear(g) + 0.0722 * colorToLinear(b)

/**
 * The contrast ratio between two colours, from 1 to 21, as WCAG defines it: text needs 4.5 against its background at
 * level AA, or 3 when it is large.
 *
 * @param first - One colour.
 * @param second - The other; the order does not matter.
 */
export const colorContrast = (first: Rgba, second: Rgba) => {
  const [lighter = 0, darker = 0] = [colorLuminance(first), colorLuminance(second)].sort((a, b) => b - a)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * Converts sRGB to OKLab with the matrices CSS Color 4 publishes.
 *
 * @param rgba - Colour to convert.
 * @returns Lightness from 0 to 1 and the a and b axes.
 */
export const colorToOklab = ({ r, g, b }: Rgba) => {
  const lr = colorToLinear(r)
  const lg = colorToLinear(g)
  const lb = colorToLinear(b)
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  }
}

/**
 * Finds the hue, in degrees from 0 to 360, shared by HSL and HWB.
 *
 * @param rgba - Colour to read.
 */
export const colorToHue = ({ r, g, b }: Rgba) => {
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  if (delta === 0) return 0
  const hue = max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4
  return (hue * 60 + 360) % 360
}

/**
 * Writes an sRGB colour in a CSS notation, adding alpha only when it is not opaque.
 *
 * @param rgba - Colour to write.
 * @param notation - Notation to write it in.
 */
export const colorFormat = (rgba: Rgba, notation: ColorNotation) => {
  const { r, g, b, a } = rgba
  const alpha = a < 1 ? ` / ${numberFormat(a, 2)}` : ''

  switch (notation) {
    case 'hex': {
      const channels = [r, g, b, ...(a < 1 ? [Math.round(a * 255)] : [])]
      return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
    }
    case 'rgb':
      return `rgb(${r} ${g} ${b}${alpha})`
    case 'hsl': {
      const max = Math.max(r, g, b) / 255
      const min = Math.min(r, g, b) / 255
      const lightness = (max + min) / 2
      const saturation = max === min ? 0 : (max - min) / (1 - Math.abs(2 * lightness - 1))
      return `hsl(${numberFormat(colorToHue(rgba), 1)} ${numberFormat(saturation * 100, 1)}% ${numberFormat(lightness * 100, 1)}%${alpha})`
    }
    case 'hwb':
      return `hwb(${numberFormat(colorToHue(rgba), 1)} ${numberFormat((Math.min(r, g, b) / 255) * 100, 1)}% ${numberFormat((1 - Math.max(r, g, b) / 255) * 100, 1)}%${alpha})`
    case 'oklab': {
      const lab = colorToOklab(rgba)
      return `oklab(${numberFormat(lab.l, 3)} ${numberFormat(lab.a, 3)} ${numberFormat(lab.b, 3)}${alpha})`
    }
    case 'oklch': {
      const lab = colorToOklab(rgba)
      const chroma = Math.hypot(lab.a, lab.b)
      // greys have no hue; 0 keeps the value readable where `none` would surprise
      const hue = chroma < 0.0001 ? 0 : ((Math.atan2(lab.b, lab.a) * 180) / Math.PI + 360) % 360
      return `oklch(${numberFormat(lab.l, 3)} ${numberFormat(chroma, 3)} ${numberFormat(hue, 1)}${alpha})`
    }
  }
}

/**
 * Tells which of the {@link colorNotations} a colour is written in, so picking keeps it.
 *
 * @param value - Colour as written.
 * @returns The notation, or `undefined` for keywords and other notations.
 */
export const colorDetectNotation = (value: string): ColorNotation | undefined => {
  const text = value.trim().toLowerCase()
  if (colorHexPattern.test(text)) return 'hex'

  const name = /^([a-z]+)\(/.exec(text)?.[1]
  if (name === 'rgba') return 'rgb'
  if (name === 'hsla') return 'hsl'
  return colorNotations.find((notation) => notation === name)
}

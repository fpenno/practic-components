// the types of the modules imported below are declared in the package's `@types`, which TypeScript loads only when asked
/// <reference types="react-syntax-highlighter" />
import { vs, vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import type { Theme } from '@/components/app/use-theme'
import { colorContrast, colorFormat, colorParseHex, type Rgba } from '@/lib/color-convert'

// the colours only: the block around it (`MarkdownContent`'s `pre`, or the caller's) keeps its own spacing, background
// and type, which the theme's block style would replace. The block style is left out rather than overridden: the light
// theme sets `backgroundColor` and the dark one `background`, and React warns when a style mixing both changes mode
const blockStyleKey = 'pre[class*="language-"]'

/** A Prism style for `react-syntax-highlighter`: CSS properties by selector. */
type HighlightStyle = typeof vs

// the background `MarkdownContent`'s code block shows on bui's default page in each mode (6% of the text colour over
// `Canvas`), a little darker in light mode and lighter in dark mode, for pages that are not quite white or black
export const highlightBackgrounds = { light: { r: 230, g: 230, b: 230, a: 1 }, dark: { r: 42, g: 42, b: 42, a: 1 } } satisfies Record<Theme, Rgba>
// what a colour moves toward until it reads: black on a light block, white on a dark one
const highlightTowards = { light: { r: 0, g: 0, b: 0, a: 1 }, dark: { r: 255, g: 255, b: 255, a: 1 } } satisfies Record<Theme, Rgba>
/** The contrast WCAG asks of text at level AA. */
const highlightContrast = 4.5

/**
 * A highlight style whose every token colour reads on the code block, at least {@link highlightContrast} to 1: the
 * Visual Studio colours keep their hue, and those too faint (Prism's `vs` orange measures under 2) move toward black in
 * light mode, or white in dark mode, by the smallest step that is enough.
 *
 * @param style - The style to adjust.
 * @param theme - The mode it shows in.
 */
function highlightReadable(style: HighlightStyle, theme: Theme): HighlightStyle {
  const background = highlightBackgrounds[theme]
  const toward = highlightTowards[theme]
  return Object.fromEntries(
    Object.entries(style).map(([selector, rules]) => {
      const color = typeof rules.color === 'string' ? colorParseHex(rules.color) : undefined
      if (!color) return [selector, rules]
      let readable = color
      for (let step = 1; step <= 20 && colorContrast(readable, background) < highlightContrast; step++) {
        const mix = (from: number, to: number) => Math.round(from + ((to - from) * step) / 20)
        readable = { r: mix(color.r, toward.r), g: mix(color.g, toward.g), b: mix(color.b, toward.b), a: color.a }
      }
      return [selector, { ...rules, color: colorFormat(readable, 'hex') }]
    }),
  )
}

export const highlightThemes = {
  light: highlightReadable({ ...vs, [blockStyleKey]: {} }, 'light'),
  dark: highlightReadable({ ...vscDarkPlus, [blockStyleKey]: {} }, 'dark'),
} satisfies Record<Theme, HighlightStyle>

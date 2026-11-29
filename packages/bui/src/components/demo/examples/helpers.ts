import { cn, colorFormat, cssValueSplit, type Rgba } from '@practic/bui/lib'

/** The app's ink colour, as sRGB channels. */
export const ink: Rgba = { r: 20, g: 22, b: 28, a: 1 }

/** The ink colour written in the notations a stylesheet might ask for. */
export const inkCss = {
  hex: colorFormat(ink, 'hex'),
  oklch: colorFormat(ink, 'oklch'),
}

/**
 * Class names for a tab, letting the caller's classes win over the defaults.
 *
 * @param active - Whether the tab is the selected one.
 * @param className - The caller's own classes.
 */
export const tabClass = (active: boolean, className?: string) => cn('px-3 font-normal', active && 'font-semibold', className)

/** Each layer of a `box-shadow` value. */
export const shadowLayers = cssValueSplit('0 1px 2px black, 0 0 0 1px white', ',')

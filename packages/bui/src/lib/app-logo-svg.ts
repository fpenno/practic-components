import type { Theme } from '@/components/app/use-theme'
import darkSvg from '@/assets/practic-logo-dark.svg?raw'
import lightSvg from '@/assets/practic-logo-light.svg?raw'

/**
 * The crow logo's SVG markup for each colour mode, built from the same files as `@practic/bui/assets/*`, for code that
 * draws the logo itself rather than linking a file: a server rendering app icons, which has no URL to fetch from and
 * whose bundler may not resolve a package's files at run time.
 */
export const appLogoSvg = { light: lightSvg, dark: darkSvg } satisfies Record<Theme, string>

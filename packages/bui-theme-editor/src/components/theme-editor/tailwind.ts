import type { CompileTailwind } from './theme-editor'
import type { TailwindListClasses } from '@practic/bui/widgets/css'

/**
 * Compiles a theme's `@apply` rules for `ThemeEditor.Root`'s `compileTailwind`, loading Tailwind's compiler only once a
 * theme first uses `@apply`. Needs the optional `tailwindcss` peer.
 *
 * @param rules - Theme rules containing `@apply`.
 */
export const tailwindCompile: CompileTailwind = async (rules) => (await import('@practic/bui/tailwind')).tailwindCompileRules(rules)

/**
 * Lists the classes the Tailwind class field suggests and checks, for `ThemeEditor.Root`'s `listTailwindClasses`,
 * loading Tailwind's design system on first use. Needs the optional `tailwindcss` peer.
 */
export const tailwindListClasses: TailwindListClasses = async () => (await import('@practic/bui/tailwind')).tailwindListClasses()

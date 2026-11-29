import type { TailwindClasses } from '@/widgets/css/tailwind-class-field'
import { __unstable__loadDesignSystem, compile } from 'tailwindcss'
import theme from 'tailwindcss/theme.css?raw'
import utilities from 'tailwindcss/utilities.css?raw'

// only what `@apply` needs: the theme's values and the utility definitions, without preflight or page scanning
const stylesheets: Record<string, string> = {
  'tailwindcss/theme.css': theme,
  'tailwindcss/utilities.css': utilities,
}

const tailwindInput = `@import 'tailwindcss/theme.css';\n@import 'tailwindcss/utilities.css';\n`

/**
 * Loads Tailwind's own stylesheets for the compiler, which cannot read files in the browser.
 *
 * @param id - Stylesheet requested by an `@import`.
 * @param base - Directory the import is resolved from.
 */
const loadStylesheet = (id: string, base: string) => {
  const content = stylesheets[id]
  return content === undefined ? Promise.reject(new Error(`Cannot load ${id} in the browser`)) : Promise.resolve({ path: id, base, content })
}

/**
 * Compiles theme rules that use `@apply` into plain CSS with Tailwind's compiler. Unknown classes reject the returned
 * promise with Tailwind's message, such as "Cannot apply unknown utility class `g`".
 *
 * @param rules - Theme rules containing `@apply`.
 * @returns The compiled rules, preceded by the theme variables they use.
 */
export async function tailwindCompileRules(rules: string) {
  const compiler = await compile(`${tailwindInput}${rules}`, { loadStylesheet })
  return compiler.build([])
}

let classList: Promise<TailwindClasses> | undefined

/**
 * Lists the utilities and variants Tailwind knows, once. Tailwind only exposes them through
 * `__unstable__loadDesignSystem`, an unstable API that may change between releases, so it stays in this module.
 *
 * @returns Class names, and variant names with their values (such as `aria-busy`).
 */
export function tailwindListClasses() {
  classList ??= __unstable__loadDesignSystem(tailwindInput, { loadStylesheet }).then((system) => ({
    classes: system.getClassList().map(([name]) => name),
    variants: system.getVariants().flatMap(({ name, values }) => [name, ...values.map((value) => `${name}-${value}`)]),
  }))
  return classList
}

import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { themeCssCheck, themeCssGetTemplateEntries, themeCssParse, themeCssRequiresTailwind, type ThemeCss } from './src/lib/theme-css'

const baseUiRoot = path.join(import.meta.dirname, 'src/components/base-ui')
const styledRoot = path.join(baseUiRoot, 'styled')
const themesRoot = path.join(baseUiRoot, 'themes')
const templateName = '_template.css'
// the part classes a release ships, one per line, which themes written for it style: compared with the styled wrappers'
// so a removed or renamed class, which breaks those themes, is seen as the major change it is
const partClassesFile = path.join(import.meta.dirname, 'api/part-classes.txt')

/**
 * Collects the part classes assigned by the styled wrappers, ordered by component file name and then by source order.
 *
 * @returns Part class names such as `AccordionRoot`.
 */
const readStyledClasses = async () => {
  const files = (await readdir(styledRoot))
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => path.basename(file, '.tsx'))
    // compare bare names so `checkbox` sorts before `checkbox-group`
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))

  const classes: string[] = []
  for (const file of files) {
    const source = await readFile(path.join(styledRoot, `${file}.tsx`), 'utf8')
    for (const match of source.matchAll(/cn\('([A-Za-z]+)'/g)) {
      if (match[1] !== undefined) classes.push(match[1])
    }
  }
  return classes
}

/**
 * Checks the template against the styled wrappers and turns it into the ordered list every theme must follow.
 *
 * @param template - Parsed template.
 * @param errors - Collector for problems found.
 * @returns The template entries in order.
 */
const checkTemplate = async (template: ThemeCss, errors: string[]) => {
  const { entries, errors: templateErrors } = themeCssGetTemplateEntries(template, templateName)
  errors.push(...templateErrors)

  const templateParts = entries.filter((entry) => entry.selector === entry.part).map((entry) => entry.part.slice(1))
  const styledClasses = await readStyledClasses()
  const length = Math.max(templateParts.length, styledClasses.length)

  for (let index = 0; index < length; index++) {
    if (templateParts[index] !== styledClasses[index]) {
      errors.push(
        `${templateName} part #${index + 1} is ${templateParts[index] ?? 'missing'}, but styled/*.tsx assigns ${styledClasses[index] ?? 'nothing'} — keep the template in sync with the styled wrappers`,
      )
      break
    }
  }

  return entries
}

/**
 * Compares the styled wrappers' part classes with the committed list, saying what each difference means for the next
 * release. With `--update`, writes the list instead, once the change and its version are intended.
 *
 * @param errors - Collector for problems found.
 */
const checkPartClasses = async (errors: string[]) => {
  const current = await readStyledClasses()
  if (process.argv.includes('--update')) {
    await writeFile(partClassesFile, `${current.join('\n')}\n`)
    return
  }
  const committed = (await readFile(partClassesFile, 'utf8')).split('\n').filter(Boolean)
  const removed = committed.filter((name) => !current.includes(name))
  const added = current.filter((name) => !committed.includes(name))
  if (removed.length > 0)
    errors.push(
      `part classes gone from styled/*.tsx: ${removed.join(', ')}. Themes styling them break, so the release needs a major; once intended, run \`bun check-themes.ts --update\``,
    )
  if (added.length > 0)
    errors.push(`part classes new in styled/*.tsx: ${added.join(', ')}. A minor release; record them with \`bun check-themes.ts --update\``)
}

const errors: string[] = []
await checkPartClasses(errors)
const themeFiles = (await readdir(themesRoot)).filter((file) => file.endsWith('.css')).sort()
const entries = await checkTemplate(themeCssParse(await readFile(path.join(themesRoot, templateName), 'utf8')), errors)
// themes using `@apply` only work once Tailwind processes them, so the summary says which ones are plain CSS
const themeLabels: string[] = []

for (const file of themeFiles.filter((file) => file !== templateName)) {
  try {
    const text = await readFile(path.join(themesRoot, file), 'utf8')
    errors.push(...themeCssCheck(file, themeCssParse(text), entries))
    themeLabels.push(`${file} (${themeCssRequiresTailwind(text) ? 'needs Tailwind' : 'plain CSS'})`)
  } catch (error) {
    errors.push(`${file}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'))
  process.exit(1)
}

console.log(`✓ ${templateName} matches styled/*.tsx (${entries.length} selectors); themes in order: ${themeLabels.join(', ')}`)

/** Where a node of a theme file sits in its source, so serializing reproduces the file exactly. */
export type ThemeCssSource = {
  /** Whitespace between the previous node and this one, kept so serializing reproduces the file exactly. */
  before: string
  /** The node's exact source text. */
  raw: string
  line: number
}

export type ThemeCssNode = ThemeCssSource &
  (
    | /** A selector block kept as a comment, such as `/* .AccordionRoot {} *\/`. */
      { kind: 'scaffold'; selector: string; body: string }
      /** An active CSS rule. */
    | { kind: 'rule'; selector: string; body: string }
    /** Any other comment, such as a section note. */
    | { kind: 'comment'; text: string }
  )

export type ThemeCss = {
  nodes: ThemeCssNode[]
  /** Whitespace after the last node. */
  trailing: string
}

/** A comment or declaration inside a rule; `@apply` is kept as a declaration whose property is `@apply`. */
export type ThemeCssBodyItem = { kind: 'comment'; text: string } | { kind: 'declaration'; property: string; value: string }

/**
 * Property values to set per selector; a `null` value removes that declaration, and a `null` selector entry removes the
 * rule (commenting a template selector back into its scaffold, deleting any other rule).
 */
export type ThemeCssEdits = Record<string, Record<string, string | null> | null>

// a comment whose whole content is `selector { body }`
const scaffoldPattern = /^([^{}]+?)\s*\{([\s\S]*)\}$/
// a runtime variable kept as a reminder inside an active rule, such as `/* --accordion-panel-height: ; */`
const runtimeVariablePattern = /^(--[\w-]+):\s*;$/

/**
 * Collapses whitespace so selectors compare equal regardless of formatting.
 *
 * @param selector - Selector text as written in the file.
 * @returns The selector with runs of whitespace replaced by single spaces.
 */
export const themeCssNormalizeSelector = (selector: string) => selector.trim().replace(/\s+/g, ' ')

/**
 * Lists the Base UI runtime variables a scaffold or rule mentions, commented or not.
 *
 * @param body - Declarations between the braces.
 * @returns Variable names in order of appearance.
 */
export const themeCssGetRuntimeVariables = (body: string) => body.match(/--[\w-]+/g) ?? []

/**
 * Finds the part class a selector starts with.
 *
 * @param selector - Normalized selector.
 * @returns The leading class, such as `.AccordionTrigger`, or `undefined` when the selector does not start with one.
 */
export const themeCssGetLeadingClass = (selector: string) => /^\.[A-Za-z]+/.exec(selector)?.[0]

/**
 * Detects themes that use Tailwind's `@apply`, which are not plain CSS: they must be processed by Tailwind (at build
 * time, or in the browser with `@tailwindcss/browser`) before they style anything.
 *
 * @param css - Theme file contents.
 */
export const themeCssRequiresTailwind = (css: string) => /(^|[\s;{])@apply\s/.test(css)

/**
 * Finds the end of a comment, failing loudly so malformed themes are reported instead of misread.
 *
 * @param text - Text containing the comment.
 * @param start - Index of the comment's opening `/*`.
 * @param line - Line number used in the error message.
 * @returns The index just past the closing `*\/`.
 */
const findCommentEnd = (text: string, start: number, line: number) => {
  const end = text.indexOf('*/', start + 2)
  if (end === -1) throw new Error(`Unterminated comment at line ${line}`)
  return end + 2
}

/**
 * Reads a theme file into top-level comments, commented scaffolds, and active rules. Themes are flat by contract
 * (no at-rules or nesting), which keeps this parser small and lets the theme checker and editor share it.
 *
 * @param text - Contents of a theme or template file.
 * @returns The nodes in file order, keeping their exact text so {@link themeCssSerialize} reproduces the input.
 */
export const themeCssParse = (text: string): ThemeCss => {
  const nodes: ThemeCssNode[] = []
  const nonSpace = /\S/g
  let index = 0
  let line = 1

  while (true) {
    nonSpace.lastIndex = index
    const start = nonSpace.exec(text)?.index
    if (start === undefined) return { nodes, trailing: text.slice(index) }

    const before = text.slice(index, start)
    index = start
    line += before.split('\n').length - 1

    let end: number
    let node: ThemeCssNode

    if (text.startsWith('/*', index)) {
      end = findCommentEnd(text, index, line)
      const raw = text.slice(index, end)
      const content = raw.slice(2, -2).trim()
      const scaffold = scaffoldPattern.exec(content)
      node =
        scaffold?.[1] !== undefined && scaffold[2] !== undefined
          ? { kind: 'scaffold', selector: themeCssNormalizeSelector(scaffold[1]), body: scaffold[2], before, raw, line }
          : { kind: 'comment', text: content, before, raw, line }
    } else {
      const open = text.indexOf('{', index)
      if (open === -1) throw new Error(`Expected a rule at line ${line}`)

      const selector = themeCssNormalizeSelector(text.slice(index, open))
      if (selector.startsWith('@')) throw new Error(`At-rules are not allowed in themes (line ${line}): ${selector}`)

      // the body may hold commented declarations, so braces inside comments do not count
      let cursor = open + 1
      while (text.charAt(cursor) !== '}') {
        if (cursor >= text.length) throw new Error(`Unclosed rule at line ${line}`)
        if (text.startsWith('/*', cursor)) {
          cursor = findCommentEnd(text, cursor, line)
          continue
        }
        if (text.charAt(cursor) === '{') {
          throw new Error(`Nested rules are not allowed in themes (line ${line + text.slice(index, cursor).split('\n').length - 1})`)
        }
        cursor++
      }

      end = cursor + 1
      node = { kind: 'rule', selector, body: text.slice(open + 1, cursor), before, raw: text.slice(index, end), line }
    }

    nodes.push(node)
    line += node.raw.split('\n').length - 1
    index = end
  }
}

/**
 * Writes a parsed theme back to text.
 *
 * @param theme - Parsed theme, possibly with edited nodes.
 * @returns The theme file contents; identical to the parsed input when nothing was edited.
 */
export const themeCssSerialize = (theme: ThemeCss) => theme.nodes.map((node) => node.before + node.raw).join('') + theme.trailing

/**
 * Splits a rule or scaffold body into declarations and comments, ignoring semicolons inside strings, parentheses
 * (such as `url(data:…;base64,…)`), and comments.
 *
 * @param body - Text between a rule's braces.
 * @returns The body's items in order.
 */
export const themeCssParseBody = (body: string): ThemeCssBodyItem[] => {
  const items: ThemeCssBodyItem[] = []
  let declaration = ''
  let depth = 0
  let quote: string | undefined

  const flush = () => {
    const text = declaration.trim()
    declaration = ''
    if (!text) return

    if (text.startsWith('@apply ')) {
      items.push({ kind: 'declaration', property: '@apply', value: text.slice('@apply '.length).trim() })
      return
    }

    const colon = text.indexOf(':')
    if (colon === -1) throw new Error(`Invalid declaration: ${text}`)
    items.push({ kind: 'declaration', property: text.slice(0, colon).trim(), value: text.slice(colon + 1).trim() })
  }

  for (let index = 0; index < body.length; index++) {
    const char = body.charAt(index)

    if (quote) {
      if (char === quote && body.charAt(index - 1) !== '\\') quote = undefined
    } else if (char === '"' || char === "'") {
      quote = char
    } else if (char === '(') {
      depth++
    } else if (char === ')') {
      depth--
    } else if (depth === 0 && body.startsWith('/*', index)) {
      flush()
      const end = findCommentEnd(body, index, 0)
      items.push({ kind: 'comment', text: body.slice(index + 2, end - 2).trim() })
      index = end - 1
      continue
    } else if (depth === 0 && char === ';') {
      flush()
      continue
    }

    declaration += char
  }

  flush()
  return items
}

/**
 * Turns an edited value into the value written to the theme. Edits keep the text as typed, so inputs can hold a
 * trailing space between two words; the theme gets it trimmed, and an empty `@apply` means no utilities at all.
 *
 * @param property - Edited property, or `@apply`.
 * @param edit - Value as typed, or `null` to remove the declaration.
 * @returns The trimmed value, or `null` when the declaration should be removed.
 */
const toDeclarationValue = (property: string, edit: string | null) => {
  const value = edit?.trim() ?? null
  return property === '@apply' && value === '' ? null : value
}

/**
 * Checks that a value can be written as one declaration without corrupting the theme: no braces, no comment
 * delimiters, and no semicolon that would split it into another declaration.
 *
 * @param property - Property the value is for, or `@apply` for Tailwind utilities.
 * @param value - Value as typed.
 */
export const themeCssIsValidDeclaration = (property: string, value: string) => {
  const trimmed = value.trim()
  if (/[{}]/.test(trimmed)) return false
  if (property === '@apply' && trimmed === '') return true

  try {
    const items = themeCssParseBody(property === '@apply' ? `@apply ${trimmed}` : `${property}: ${trimmed}`)
    return items.length === 1 && items[0]?.kind === 'declaration' && items[0].property === property
  } catch {
    return false
  }
}

/**
 * Renders an active rule in the formatting Prettier produces, one item per line.
 *
 * @param selector - Rule selector.
 * @param items - Declarations and comments in order.
 * @returns The rule's source text.
 */
export const themeCssRenderRule = (selector: string, items: ThemeCssBodyItem[]) => {
  const lines = items.map((item) =>
    item.kind === 'comment'
      ? `  /* ${item.text} */\n`
      : item.property === '@apply'
        ? `  @apply ${item.value};\n`
        : `  ${item.property}: ${item.value};\n`,
  )
  return `${selector} {\n${lines.join('')}}`
}

/**
 * Renders a commented scaffold exactly as `_template.css` writes it.
 *
 * @param selector - Scaffold selector.
 * @param variables - Base UI runtime variables listed by the scaffold.
 * @returns The scaffold's source text.
 */
export const themeCssRenderScaffold = (selector: string, variables: string[]) =>
  variables.length === 0 ? `/* ${selector} {} */` : `/* ${selector} {\n${variables.map((variable) => `  ${variable}: ;`).join('\n')}\n} */`

/**
 * Lists the Base UI runtime variables a rule carries: declared empty in a scaffold, or kept as comments in an active
 * rule. Variables merely referenced by values, such as `var(--radius)`, are not included.
 *
 * @param rule - A scaffold or active rule.
 * @returns Variable names in order.
 */
export const themeCssGetRuleVariables = (rule: Extract<ThemeCssNode, { kind: 'scaffold' | 'rule' }>) =>
  rule.kind === 'scaffold'
    ? themeCssGetRuntimeVariables(rule.body)
    : themeCssParseBody(rule.body).flatMap((item) => {
        const variable = item.kind === 'comment' ? runtimeVariablePattern.exec(item.text)?.[1] : undefined
        return variable ? [variable] : []
      })

/**
 * Collects the selectors a template defines, which {@link themeCssApplyEdits} comments back instead of deleting.
 *
 * @param template - Parsed `_template.css`.
 * @returns The scaffold selectors.
 */
export const themeCssGetScaffoldSelectors = (template: ThemeCss): ReadonlySet<string> =>
  new Set(template.nodes.flatMap((node) => (node.kind === 'scaffold' ? [node.selector] : [])))

/** A selector of the template, in template order. */
export type ThemeCssTemplateEntry = {
  selector: string
  /** Part class owning the selector, such as `.AccordionTrigger` for `.AccordionTrigger[data-open]`. */
  part: string
  variables: string[]
}

/**
 * Reads the template's selectors in order, which every theme must follow. The template may only hold commented
 * scaffolds, each starting with a part class.
 *
 * @param template - Parsed `_template.css`.
 * @param name - Template file name, used in messages.
 * @returns The ordered entries, and the problems found in the template.
 */
export const themeCssGetTemplateEntries = (template: ThemeCss, name = '_template.css') => {
  const entries: ThemeCssTemplateEntry[] = []
  const errors: string[] = []

  for (const node of template.nodes) {
    if (node.kind !== 'scaffold') {
      errors.push(`${name}:${node.line} only commented scaffolds are allowed in the template`)
      continue
    }

    const part = themeCssGetLeadingClass(node.selector)
    if (!part) {
      errors.push(`${name}:${node.line} scaffold does not start with a part class: ${node.selector}`)
      continue
    }

    entries.push({ selector: node.selector, part, variables: themeCssGetRuntimeVariables(node.body) })
  }

  return { entries, errors }
}

/**
 * Checks that a theme keeps every template selector exactly once, in template order, commented or active, with only
 * leading `:root` token blocks and deliberate descendant rules added.
 *
 * @param name - Theme file name, used in messages.
 * @param theme - Parsed theme.
 * @param entries - Ordered template entries, from {@link themeCssGetTemplateEntries}.
 * @returns The problems found, empty when the theme follows the template.
 */
export const themeCssCheck = (name: string, theme: ThemeCss, entries: ThemeCssTemplateEntry[]): string[] => {
  const errors: string[] = []
  const templateSelectors = new Set(entries.map((entry) => entry.selector))
  let expected = 0

  for (const node of theme.nodes) {
    if (node.kind === 'comment') continue

    const entry = entries[expected]

    // tokens lead the file, including variants such as `:root.dark`
    if (expected === 0 && node.kind === 'rule' && node.selector.startsWith(':root')) continue

    if (entry && node.selector === entry.selector) {
      const missing = node.kind === 'rule' ? entry.variables.filter((variable) => !node.body.includes(variable)) : []
      if (missing.length > 0) {
        errors.push(`${name}:${node.line} ${node.selector} must keep its runtime variables (as comments): ${missing.join(', ')}`)
      }
      expected++
      continue
    }

    if (templateSelectors.has(node.selector)) {
      const position = entries.findIndex((candidate) => candidate.selector === node.selector)
      errors.push(
        position < expected
          ? `${name}:${node.line} ${node.selector} appears more than once`
          : `${name}:${node.line} expected ${entry?.selector ?? 'end of file'}, found ${node.selector} — selectors are missing or out of template order`,
      )
      return errors
    }

    // the part owning the selectors consumed so far, which descendant and state rules must start with
    const currentPart = entries[expected - 1]?.part
    const extendsPart =
      node.kind === 'rule' &&
      currentPart !== undefined &&
      node.selector.split(',').every((selector) => themeCssGetLeadingClass(selector.trim()) === currentPart)

    if (!extendsPart) {
      errors.push(
        node.kind === 'scaffold'
          ? `${name}:${node.line} commented selector is not in the template: ${node.selector}`
          : `${name}:${node.line} ${node.selector} must start with ${currentPart ?? 'a part class'} and sit inside that part's selectors (only :root token blocks may lead the file)`,
      )
    }
  }

  if (expected < entries.length) {
    errors.push(`${name} ends before ${entries[expected]?.selector} — ${entries.length - expected} template selectors are missing`)
  }

  return errors
}

/**
 * Builds a rule or scaffold node from its source text, keeping the position of the node it replaces.
 *
 * @param kind - Whether the node is an active rule or a scaffold.
 * @param selector - Node selector.
 * @param raw - Rendered source text.
 * @param position - Whitespace before the node and its line.
 */
const makeNode = (kind: 'rule' | 'scaffold', selector: string, raw: string, position: Pick<ThemeCssNode, 'before' | 'line'>): ThemeCssNode => ({
  kind,
  selector,
  raw,
  body: raw.slice(raw.indexOf('{') + 1, raw.lastIndexOf('}')),
  before: position.before,
  line: position.line,
})

/**
 * Applies property edits to a theme while keeping its contract:
 * - a scaffold becomes an active rule in place when it gains a declaration, keeping its runtime variables as comments;
 * - a template rule turns back into its scaffold when it loses its last declaration or its entry is `null`;
 * - any other rule stays (empty) when it loses its last declaration, and is deleted when its entry is `null`;
 * - a selector the theme lacks is inserted at the end of its part's selectors, or after the leading `:root` blocks.
 *
 * Untouched nodes keep their exact text.
 *
 * @param theme - Parsed theme to edit.
 * @param edits - Values to set per selector.
 * @param templateSelectors - Selectors that have a scaffold in `_template.css`; when omitted, every existing selector
 *   is treated as one.
 * @returns A new theme; the input is not modified.
 */
export const themeCssApplyEdits = (theme: ThemeCss, edits: ThemeCssEdits, templateSelectors?: ReadonlySet<string>): ThemeCss => {
  const isTemplateSelector = (selector: string) => templateSelectors?.has(selector) ?? true

  const nodes = theme.nodes.flatMap((node): ThemeCssNode[] => {
    if (node.kind === 'comment' || !(node.selector in edits)) return [node]

    const nodeEdits = edits[node.selector]
    const variables = themeCssGetRuleVariables(node)
    const items: ThemeCssBodyItem[] =
      nodeEdits === null
        ? []
        : node.kind === 'rule'
          ? themeCssParseBody(node.body)
          : // runtime variables listed by a scaffold become comments once it is active
            variables.map((variable) => ({ kind: 'comment', text: `${variable}: ;` }))

    for (const [property, edit] of Object.entries(nodeEdits ?? {})) {
      const index = items.findIndex((item) => item.kind === 'declaration' && item.property === property)
      const value = toDeclarationValue(property, edit)
      if (value === null) {
        if (index !== -1) items.splice(index, 1)
      } else if (index === -1) {
        items.push({ kind: 'declaration', property, value })
      } else {
        items[index] = { kind: 'declaration', property, value }
      }
    }

    if (items.some((item) => item.kind === 'declaration')) return [makeNode('rule', node.selector, themeCssRenderRule(node.selector, items), node)]
    if (isTemplateSelector(node.selector)) return [makeNode('scaffold', node.selector, themeCssRenderScaffold(node.selector, variables), node)]
    return nodeEdits === null ? [] : [makeNode('rule', node.selector, themeCssRenderRule(node.selector, items), node)]
  })

  const existing = new Set(theme.nodes.map((node) => (node.kind === 'comment' ? undefined : node.selector)))

  for (const [selector, nodeEdits] of Object.entries(edits)) {
    if (nodeEdits === null || existing.has(selector)) continue

    const items: ThemeCssBodyItem[] = Object.entries(nodeEdits).flatMap(([property, edit]) => {
      const value = toDeclarationValue(property, edit)
      return value === null ? [] : [{ kind: 'declaration', property, value }]
    })
    const part = themeCssGetLeadingClass(selector)
    const isOwner = (node: ThemeCssNode) =>
      node.kind !== 'comment' && (part ? themeCssGetLeadingClass(node.selector) === part : node.selector.startsWith(':root'))
    const index = nodes.findLastIndex(isOwner) + 1

    // a part class the theme does not know has no place in its order
    if (part && index === 0) continue

    const next = nodes[index]
    const node = makeNode('rule', selector, themeCssRenderRule(selector, items), { before: index === 0 ? (next?.before ?? '') : '\n', line: 0 })
    if (index === 0 && next) nodes[index] = { ...next, before: '\n\n' }
    nodes.splice(index, 0, node)
  }

  return { ...theme, nodes }
}

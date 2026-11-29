import type { DSNode, DSNodeGroup } from 'css-tree'
import { parse, walk } from 'css-tree/definition-syntax'
import { colorHexPattern } from './color-convert'

/** The parts of a `@webref/css` feature this module reads. */
/** A property, type or function as `@webref/css` describes it. */
export type WebrefFeature = { name: string; syntax?: string; styleDeclaration?: string[] }

/** The parts of `@webref/css`'s `css.json` this module reads. */
export type WebrefCss = { properties: WebrefFeature[]; types: WebrefFeature[]; functions: WebrefFeature[] }

/** Every kind of value, in the order an editor offers them; custom properties may hold any of them. */
export const cssValueKinds = [
  'color',
  'length',
  'percentage',
  'number',
  'integer',
  'angle',
  'time',
  'easing',
  'shadow',
  'image',
  'sides',
  'border',
  'transition',
  'transform',
  'font-family',
  'keyword',
  'var',
  'text',
] as const

/** What a value is, which decides the editor offered for it. */
export type CssValueKind = (typeof cssValueKinds)[number]

/**
 * How a property arranges its values: one value, one to four box sides (`padding`), a comma-separated list
 * (`box-shadow`), or a combination of different parts (`border`).
 */
export type CssValueShape = 'single' | 'sides' | 'list' | 'combination'

/** Bounds from the syntax, such as `<length [0,∞]>`; `null` is unbounded. */
export type CssValueNumberRange = { min: number | null; max: number | null }

/** What a property accepts; results are cached and shared, so they are read-only. */
export type CssValuePropertyInfo = {
  /** Kinds of values the property accepts, in syntax order, keywords excluded. */
  readonly kinds: readonly CssValueKind[]
  readonly keywords: readonly string[]
  readonly ranges: Readonly<Partial<Record<CssValueKind, Readonly<CssValueNumberRange>>>>
  readonly shape: CssValueShape
  /** Syntax types the property references, directly or through others, such as `line-style` for `border`. */
  readonly types: readonly string[]
}

export type CssValueTypes = {
  /** Reads what a property accepts, or `undefined` for custom and unknown properties. */
  getPropertyInfo: (property: string) => CssValuePropertyInfo | undefined
  /** Decides what a value is, using the property's syntax first and the value itself otherwise. */
  detectValueKind: (property: string, value: string) => CssValueKind
  /** Converts a name written as in CSS or in React's `style={}` (`backgroundColor`) to the CSS property name. */
  toCssPropertyName: (name: string) => string
  /**
   * Lists the kinds a value of a property can be edited as: its composite kind first (such as `sides` for `padding`),
   * then the kinds and keywords its syntax accepts, `var`, and `text`; custom and unknown properties may hold any kind.
   */
  getKindOptions: (property: string) => CssValueKind[]
  /**
   * Lists the keywords a type spells out itself, such as the current `<system-color>` names without the deprecated
   * ones; with `deep`, the keywords of the types it references too, such as every easing keyword of
   * `<easing-function>`.
   */
  getTypeKeywords: (type: string, deep?: boolean) => string[]
  /** Lists the functions a type accepts, following the types it references, such as every `<transform-function>`. */
  getTypeFunctions: (type: string) => string[]
  /** Lists the kinds a function's arguments accept, such as `angle` for `rotate`. */
  getFunctionKinds: (name: string) => CssValueKind[]
}

/** Keywords every property accepts. */
export const cssValueGlobalKeywords = ['inherit', 'initial', 'unset', 'revert', 'revert-layer']

// types edited as a whole rather than through the types they reference
const atomicTypes: Record<string, CssValueKind[]> = {
  color: ['color'],
  length: ['length'],
  percentage: ['percentage'],
  'length-percentage': ['length', 'percentage'],
  number: ['number'],
  integer: ['integer'],
  angle: ['angle'],
  'angle-percentage': ['angle', 'percentage'],
  time: ['time'],
  'time-percentage': ['time', 'percentage'],
  'easing-function': ['easing'],
  shadow: ['shadow'],
  'spread-shadow': ['shadow'],
  image: ['image'],
}

// CSS Values units that are not lengths; any other unit is a length
const unitKinds: Record<string, CssValueKind> = { deg: 'angle', grad: 'angle', rad: 'angle', turn: 'angle', s: 'time', ms: 'time' }

/** Matches a number with an optional unit, such as `0.25rem`, `50%` or `-2`, capturing the number and the unit. */
export const cssValueDimensionPattern = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-z]*|%)$/i

type Collected = {
  kinds: CssValueKind[]
  keywords: string[]
  functions: string[]
  ranges: Partial<Record<CssValueKind, CssValueNumberRange>>
  types: string[]
}

/**
 * Splits a number with an optional unit, such as `0.25rem`, `50%`, or `2`.
 *
 * @param value - Value as written.
 * @returns The number and its unit (empty for a bare number), or `undefined` when the value is not a dimension.
 */
export const cssValueParseDimension = (value: string) => {
  const match = cssValueDimensionPattern.exec(value.trim())
  return match?.[1] === undefined ? undefined : { number: Number(match[1]), unit: (match[2] ?? '').toLowerCase() }
}

/**
 * Splits a value at spaces or commas outside parentheses, such as the layers of a `box-shadow` or the parts of a
 * `border`.
 *
 * @param value - Value as written.
 * @param separator - `' '` for space-separated parts, `','` for comma-separated layers.
 * @returns The trimmed, non-empty parts.
 */
export const cssValueSplit = (value: string, separator: ' ' | ',') => {
  const parts: string[] = []
  let depth = 0
  let part = ''

  for (const char of value) {
    if (char === '(') depth++
    if (char === ')') depth--
    const splits = depth === 0 && (separator === ',' ? char === ',' : /\s/.test(char))
    if (splits) {
      parts.push(part)
      part = ''
    } else {
      part += char
    }
  }

  parts.push(part)
  return parts.map((item) => item.trim()).filter(Boolean)
}

/**
 * Finds the line style type a border-like property uses: `<line-style>`, or a variant such as `<outline-line-style>`,
 * which adds `auto`.
 *
 * @param info - What the property accepts.
 * @returns The type name, or `undefined` when the property has no line style.
 */
export const cssValueGetLineStyleType = (info: CssValuePropertyInfo) => info.types.find((type) => type.endsWith('line-style'))

/**
 * Picks the composite editor a property calls for, from the shape and types of its syntax: transitions (a list of
 * `<single-transition>`), transforms, font stacks, box sides, borders (a width, a line style, and colour), shadows,
 * easing functions, and images such as gradients.
 *
 * @param info - What the property accepts, if it is known.
 */
export const cssValueGetCompositeKind = (info: CssValuePropertyInfo | undefined): CssValueKind | undefined => {
  if (!info) return undefined
  if (info.types.includes('single-transition')) return 'transition'
  if (info.types.includes('transform-list')) return 'transform'
  if (info.types.includes('font-family-name')) return 'font-family'
  if (info.shape === 'sides') return 'sides'
  if (info.shape === 'combination' && cssValueGetLineStyleType(info) && info.kinds.includes('color')) return 'border'
  if (info.kinds.includes('shadow')) return 'shadow'
  if (info.kinds.length === 1 && (info.kinds[0] === 'easing' || info.kinds[0] === 'image')) return info.kinds[0]
  return undefined
}

/**
 * Reads a range bound as a number. css-tree keeps bounds with units as written (`[0s,∞]` gives `'0s'`), although its
 * published types declare numbers, so the value is read through its text.
 *
 * @param bound - Bound from a parsed range, or `null` when unbounded.
 */
const toBound = (bound: number | null) => (bound === null ? null : Number.parseFloat(String(bound)))

/**
 * Adds an item to a list unless it is already there, keeping the order items were found in.
 *
 * @param list - List to extend.
 * @param item - Item to add.
 */
const addOnce = <T>(list: T[], item: T) => {
  if (!list.includes(item)) list.push(item)
}

/**
 * Builds the value type lookups from `@webref/css` data.
 *
 * @param css - The contents of `@webref/css`'s `css.json`.
 */
export function cssValueCreateTypes(css: WebrefCss): CssValueTypes {
  const propertySyntaxes = new Map<string, string>()
  const typeSyntaxes = new Map<string, string>()
  const propertyNames = new Map<string, string>()
  const parsed = new Map<string, DSNodeGroup>()
  const infos = new Map<string, CssValuePropertyInfo | undefined>()

  for (const property of css.properties) {
    if (property.syntax) propertySyntaxes.set(property.name, property.syntax)
    for (const name of property.styleDeclaration ?? []) propertyNames.set(name, property.name)
  }
  // a few types are defined again for narrower scopes; the general definition comes first. Function types such as
  // `<oklch()>` are listed under `functions`, named with their parentheses
  for (const type of [...css.types, ...css.functions]) {
    if (type.syntax && !typeSyntaxes.has(type.name)) typeSyntaxes.set(type.name, type.syntax)
  }

  /**
   * Parses a value definition syntax once.
   *
   * @param syntax - Syntax such as `<length> | auto`.
   */
  const parseSyntax = (syntax: string) => {
    let node = parsed.get(syntax)
    if (!node) {
      node = parse(syntax)
      parsed.set(syntax, node)
    }
    return node
  }

  /**
   * Walks a syntax, expanding the types and properties it references, to collect the kinds, keywords, and functions
   * it accepts. Function arguments are skipped, since they describe the function rather than the value.
   *
   * @param node - Syntax node to walk.
   * @param into - Collector for what is found.
   * @param seen - Types and properties already expanded, which also stops recursive definitions.
   * @param atomic - Whether types in {@link atomicTypes} stop the expansion.
   */
  const collect = (node: DSNode, into: Collected, seen: Set<string>, atomic: boolean) => {
    if (node.type === 'Group') {
      let functionDepth = 0
      for (const term of node.terms) {
        if (term.type === 'Function') {
          if (functionDepth === 0) addOnce(into.functions, term.name)
          functionDepth++
        } else if (functionDepth > 0) {
          if (term.type === 'Token' && term.value === ')') functionDepth--
        } else {
          collect(term, into, seen, atomic)
        }
      }
    } else if (node.type === 'Multiplier') {
      collect(node.term, into, seen, atomic)
    } else if (node.type === 'Keyword') {
      addOnce(into.keywords, node.name)
    } else if (node.type === 'Property') {
      const syntax = propertySyntaxes.get(node.name)
      if (syntax && !seen.has(`'${node.name}'`)) {
        seen.add(`'${node.name}'`)
        collect(parseSyntax(syntax), into, seen, atomic)
      }
    } else if (node.type === 'Type') {
      addOnce(into.types, node.name)
      const kinds = atomic ? atomicTypes[node.name] : undefined
      const syntax = typeSyntaxes.get(node.name)

      if (kinds) {
        for (const kind of kinds) {
          addOnce(into.kinds, kind)
          if (node.opts?.type === 'Range') into.ranges[kind] ??= { min: toBound(node.opts.min), max: toBound(node.opts.max) }
        }
      } else if (syntax) {
        if (!seen.has(node.name)) {
          seen.add(node.name)
          collect(parseSyntax(syntax), into, seen, atomic)
        }
      } else if (!node.name.endsWith('()')) {
        // primitive types without a value editor of their own, such as <string>, <url>, or <custom-ident>; function
        // types without a published syntax are left out, since nothing is known about their arguments
        addOnce(into.kinds, atomicTypes[node.name]?.[0] ?? 'text')
      }
    }
  }

  /**
   * Collects everything a syntax node accepts.
   *
   * @param node - Syntax node.
   * @param atomic - Whether types in {@link atomicTypes} stop the expansion.
   */
  const collectNode = (node: DSNode, atomic: boolean) => {
    const into: Collected = { kinds: [], keywords: [], functions: [], ranges: {}, types: [] }
    collect(node, into, new Set(), atomic)
    return into
  }

  /**
   * Collects everything a syntax accepts.
   *
   * @param syntax - Value definition syntax.
   * @param atomic - Whether types in {@link atomicTypes} stop the expansion.
   */
  const collectSyntax = (syntax: string, atomic: boolean) => collectNode(parseSyntax(syntax), atomic)

  /**
   * Classifies how a syntax arranges its values.
   *
   * @param node - Syntax node.
   * @param seen - Properties already followed, which stops recursive definitions.
   */
  const shapeOf = (node: DSNode, seen: Set<string>): CssValueShape => {
    if (node.type === 'Multiplier') {
      if (node.comma) return 'list'
      if (node.min === 1 && node.max >= 2 && node.max <= 4) return 'sides'
      return shapeOf(node.term, seen)
    }
    if (node.type === 'Property') {
      const syntax = propertySyntaxes.get(node.name)
      if (!syntax || seen.has(node.name)) return 'single'
      seen.add(node.name)
      return shapeOf(parseSyntax(syntax), seen)
    }
    if (node.type !== 'Group') return 'single'

    const [first] = node.terms
    if (node.terms.length === 1 && first) return shapeOf(first, seen)
    // combined keywords, such as `object-fit`'s `[contain | cover] || scale-down`, are still picked as one value
    if (node.combinator === '||' || node.combinator === '&&') return collectNode(node, true).kinds.length > 0 ? 'combination' : 'single'
    if (node.combinator === '|') return node.terms.map((term) => shapeOf(term, seen)).find((shape) => shape !== 'single') ?? 'single'
    // a juxtaposition like `border-radius` starts with its sides
    return first && shapeOf(first, seen) === 'sides' ? 'sides' : 'single'
  }

  const color = collectSyntax('<color>', false)
  const colorKeywords = new Set(color.keywords.map((keyword) => keyword.toLowerCase()))
  const colorFunctions = new Set(color.functions)
  const easingFunctions = new Set(collectSyntax('<easing-function>', false).functions)
  const imageFunctions = new Set(collectSyntax('<image>', false).functions)

  /**
   * Reads what a property accepts, caching the result.
   *
   * @param property - CSS property name.
   */
  const getPropertyInfo = (property: string) => {
    if (infos.has(property)) return infos.get(property)

    const syntax = propertySyntaxes.get(property)
    let info: CssValuePropertyInfo | undefined
    if (syntax) {
      const { kinds, keywords, ranges, types } = collectSyntax(syntax, true)
      info = { kinds, keywords, ranges, types, shape: shapeOf(parseSyntax(syntax), new Set([property])) }
    }

    infos.set(property, info)
    return info
  }

  /**
   * Decides what a value is: keywords and `var()` first, then the composite kind the property calls for (such as
   * `sides` for `padding`), and otherwise the value's form (colour, dimension, function).
   *
   * @param property - Property the value belongs to; custom properties are judged by the value alone.
   * @param value - Value as written.
   */
  const detectValueKind = (property: string, value: string): CssValueKind => {
    const info = getPropertyInfo(property)
    const text = value.trim()
    const lower = text.toLowerCase()

    const composite = cssValueGetCompositeKind(info)

    if (!text) return composite ?? info?.kinds[0] ?? (info?.keywords.length ? 'keyword' : 'text')
    if (cssValueGlobalKeywords.includes(lower) || info?.keywords.some((keyword) => keyword.toLowerCase() === lower)) return 'keyword'
    if (lower.startsWith('var(')) return 'var'
    if (composite) return composite

    const functionName = /^([\w-]+)\(/.exec(lower)?.[1]
    if (colorHexPattern.test(text) || colorKeywords.has(lower) || (functionName && colorFunctions.has(functionName))) return 'color'
    if (functionName && easingFunctions.has(functionName)) return 'easing'
    if (functionName && imageFunctions.has(functionName)) return 'image'

    const unit = cssValueParseDimension(text)?.unit
    if (unit === '') return info?.kinds.includes('integer') && Number.isInteger(Number(text)) ? 'integer' : 'number'
    if (unit === '%') return 'percentage'
    if (unit !== undefined) return unitKinds[unit] ?? 'length'
    return info?.kinds.length === 1 && info.kinds[0] === 'image' ? 'image' : 'text'
  }

  return {
    getPropertyInfo,
    detectValueKind,
    toCssPropertyName: (name) => (name.startsWith('--') ? name : (propertyNames.get(name) ?? name)),
    getKindOptions: (property) => {
      const info = getPropertyInfo(property)
      if (!info) return [...cssValueKinds]

      const options: CssValueKind[] = []
      for (const kind of [cssValueGetCompositeKind(info), ...info.kinds, info.keywords.length ? 'keyword' : undefined, 'var', 'text'] as const) {
        if (kind) addOnce(options, kind)
      }
      return options
    },
    getTypeFunctions: (type) => {
      const syntax = typeSyntaxes.get(type)
      return syntax ? collectSyntax(syntax, false).functions : []
    },
    getFunctionKinds: (name) => {
      const syntax = typeSyntaxes.get(`${name}()`)
      const kinds: CssValueKind[] = []
      if (syntax) {
        walk(parseSyntax(syntax), (node) => {
          if (node.type === 'Type') for (const kind of atomicTypes[node.name] ?? []) addOnce(kinds, kind)
        })
      }
      return kinds
    },
    getTypeKeywords: (type, deep = false) => {
      const syntax = typeSyntaxes.get(type)
      if (deep) return syntax ? collectSyntax(syntax, false).keywords : []

      const keywords: string[] = []
      if (syntax) {
        walk(parseSyntax(syntax), (node) => {
          if (node.type === 'Keyword') addOnce(keywords, node.name)
        })
      }
      return keywords
    },
  }
}

let loading: Promise<CssValueTypes> | undefined

/**
 * Loads `@webref/css` on first use (it is large, so it stays out of the initial bundle) and builds the lookups once.
 */
export const cssValueLoadTypes = () => {
  loading ??= import('@webref/css/css.json').then(({ default: css }) => cssValueCreateTypes(css))
  return loading
}

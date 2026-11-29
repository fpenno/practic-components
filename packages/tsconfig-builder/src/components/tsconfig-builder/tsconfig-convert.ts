import type * as TsTypes from 'typescript'
import * as TsParams from 'typescript'
import {
  schemaGetChoices,
  jsonIsObject,
  labelCollator,
  schemaPropertiesByPath,
  type JsonValue,
  type SchemaChoice,
  type SchemaProperty,
} from './tsconfig-schema'

/** The tsconfig.json sections that hold options, each edited as a group of its own. */
export const tsConfigOptionSections = ['buildOptions', 'compilerOptions', 'typeAcquisition', 'watchOptions'] as const
/** The top-level tsconfig.json fields that are not option sections. */
export const tsConfigFileFields = ['compileOnSave', 'exclude', 'extends', 'files', 'include', 'references'] as const

/** Sections of tsconfig.json that hold named options. */
export type TsConfigOptionSection = (typeof tsConfigOptionSections)[number]

/** Top-level tsconfig.json fields that hold a single value. */
export type TsConfigField = (typeof tsConfigFileFields)[number]

/**
 * A tsconfig.json file as TypeScript reads it, assembled from TypeScript's own type for each section.
 * `ts-node` settings are left out: they configure another tool.
 */
export type TsConfig = {
  buildOptions?: TsTypes.BuildOptions
  compileOnSave?: boolean
  compilerOptions?: TsTypes.CompilerOptions
  exclude?: string[]
  extends?: string | string[]
  files?: string[]
  include?: string[]
  references?: TsTypes.ProjectReference[]
  typeAcquisition?: TsTypes.TypeAcquisition
  watchOptions?: TsTypes.WatchOptions
}

/** tsconfig.json spelling of an option section: enum names instead of enum numbers, lib names instead of lib file names. */
export type TsConfigSectionJson = TsTypes.MapLike<TsTypes.CompilerOptionsValue>

/** A tsconfig.json file as written: top-level fields keep their {@link TsConfig} types, option sections use their file spelling. */
export type TsConfigJson = { [Field in TsConfigField]?: TsConfig[Field] } & { [Section in TsConfigOptionSection]?: TsConfigSectionJson }

/** Unvalidated tsconfig.json contents, such as stored data or one edited value, for TypeScript to check. */
export type TsConfigInput = { [key: string]: JsonValue | TsConfigJson[keyof TsConfigJson] }

type TsConfigInputValue = TsConfigInput[string]

/** Value held under one option of any section, including the `configFile` source file TypeScript attaches to compiler options. */
type OptionValue = TsTypes.CompilerOptions[string]

type ArrayItem<T> = T extends (infer Item)[] ? Item : never

/** Element of an array-valued option, such as one `lib` file name. */
type OptionItem = ArrayItem<TsTypes.CompilerOptionsValue>

/** Where a schema path lives in {@link TsConfig}: a named option inside a section, or a top-level field. */
export type TsConfigEntry = { kind: 'option'; section: TsConfigOptionSection; name: string } | { kind: 'field'; field: TsConfigField }

/** A titled group of editable schema options, such as the `compilerOptions` section. */
export type TsConfigSchemaSection = {
  /** Section key in tsconfig.json, or an empty string for top-level fields. */
  path: string
  label: string
  properties: SchemaProperty[]
}

// TypeScript reports this when a config matches no files; the editor has no file system to match against
const NO_INPUTS_FOUND_CODE = 18003

const noFileSystemHost: TsTypes.ParseConfigHost = {
  useCaseSensitiveFileNames: true,
  readDirectory: () => [],
  fileExists: () => false,
  readFile: () => undefined,
}

/**
 * Turn TypeScript diagnostics into readable messages, dropping the ones caused by the missing file system.
 * @param diagnostics - Diagnostics reported by a TypeScript conversion.
 */
function getMessages(diagnostics: readonly TsTypes.Diagnostic[]): string[] {
  return diagnostics
    .filter((diagnostic) => diagnostic.code !== NO_INPUTS_FOUND_CODE)
    .map((diagnostic) => TsParams.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
}

/**
 * Identify string lists such as `include` once TypeScript has validated them.
 * @param value - Unvalidated input value.
 */
function isStringList(value: TsConfigInputValue): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

/**
 * Identify object values such as an option section.
 * @param value - Unvalidated input value.
 */
function isInputObject(value: TsConfigInputValue): value is TsConfigSectionJson | { [key: string]: JsonValue } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Convert tsconfig.json contents into {@link TsConfig}, letting TypeScript validate every section it reads.
 * `buildOptions` and `extends` are checked here: TypeScript ignores the first and would read files to resolve the second.
 * @param json - Unvalidated tsconfig.json contents.
 * @returns The converted config, keeping only fields present in the input, and readable error messages.
 */
export function tsConfigParseJson(json: TsConfigInput): { config: TsConfig; errors: string[] } {
  const {
    buildOptions,
    compileOnSave,
    compilerOptions,
    exclude,
    extends: extendsValue,
    files,
    include,
    references,
    typeAcquisition,
    watchOptions,
  } = json
  const config: TsConfig = {}
  const errors: string[] = []

  if (compilerOptions !== undefined) {
    const converted = TsParams.convertCompilerOptionsFromJson(compilerOptions, '')
    config.compilerOptions = converted.options
    errors.push(...getMessages(converted.errors))
  }

  if (typeAcquisition !== undefined) {
    const converted = TsParams.convertTypeAcquisitionFromJson(typeAcquisition, '')
    const inputKeys = new Set(isInputObject(typeAcquisition) ? Object.keys(typeAcquisition) : [])
    const options = { ...converted.options }
    // TypeScript fills in `include` and `exclude` defaults; keep only what the file sets
    for (const name of Object.keys(options)) if (!inputKeys.has(name)) delete options[name]
    config.typeAcquisition = options
    errors.push(...getMessages(converted.errors))
  }

  const fileInput = Object.fromEntries(
    Object.entries({ compileOnSave, exclude, files, include, references, watchOptions }).filter(([, value]) => value !== undefined),
  )
  if (Object.keys(fileInput).length > 0) {
    const parsed = TsParams.parseJsonConfigFileContent(fileInput, noFileSystemHost, '')
    errors.push(...getMessages(parsed.errors))

    if (typeof compileOnSave === 'boolean') config.compileOnSave = compileOnSave
    if (isStringList(exclude)) config.exclude = exclude
    if (isStringList(files)) config.files = files
    if (isStringList(include)) config.include = include
    if (parsed.projectReferences !== undefined) config.references = [...parsed.projectReferences]
    if (parsed.watchOptions !== undefined) config.watchOptions = parsed.watchOptions
  }

  if (extendsValue !== undefined) {
    if (typeof extendsValue === 'string' || isStringList(extendsValue)) config.extends = extendsValue
    else errors.push("Option 'extends' requires a string or an array of strings.")
  }

  if (buildOptions !== undefined) {
    if (isInputObject(buildOptions)) {
      const options: TsTypes.BuildOptions = {}
      for (const [name, value] of Object.entries(buildOptions)) {
        if (typeof value === 'boolean') options[name] = value
        else errors.push(`Build option '${name}' requires a value of type boolean.`)
      }
      config.buildOptions = options
    } else {
      errors.push("Option 'buildOptions' requires an object.")
    }
  }

  return { config, errors }
}

/**
 * Key values by their JSON text, since enum numbers, strings, arrays, and file names need structural comparison.
 * @param value - Schema value, option value, or array item.
 */
export function tsConfigSerializeOptionValue(value: JsonValue | OptionValue | OptionItem): string {
  return JSON.stringify(value) ?? 'undefined'
}

/**
 * Locate a schema path in {@link TsConfig}.
 * @param path - Dot-separated schema path, such as `include` or `compilerOptions.strict`.
 * @returns The entry, or undefined for paths the editor does not support (such as `ts-node` options).
 */
export function tsConfigGetEntry(path: string): TsConfigEntry | undefined {
  const [head = '', ...rest] = path.split('.')
  const field = tsConfigFileFields.find((candidate) => candidate === head)
  if (field !== undefined) return rest.length === 0 ? { kind: 'field', field } : undefined

  const section = tsConfigOptionSections.find((candidate) => candidate === head)
  return section !== undefined && rest.length === 1 && rest[0] !== undefined ? { kind: 'option', section, name: rest[0] } : undefined
}

/**
 * Sort a schema section's options by name.
 * @param properties - Options to sort.
 */
function sortProperties(properties: SchemaProperty[]): SchemaProperty[] {
  return properties.toSorted((left, right) => labelCollator.compare(left.path, right.path))
}

/** Editable options grouped as in tsconfig.json: top-level fields first, then each option section, all alphabetical. */
export const tsConfigSections: TsConfigSchemaSection[] = [
  {
    path: '',
    label: 'General',
    properties: tsConfigFileFields.flatMap((field) => schemaPropertiesByPath.get(field) ?? []),
  },
  ...tsConfigOptionSections.map((section) => ({
    path: section,
    label: section,
    properties: sortProperties(
      [...schemaPropertiesByPath.values()].filter(
        (property) => tsConfigGetEntry(property.path)?.kind === 'option' && property.path.startsWith(`${section}.`),
      ),
    ),
  })),
]

/**
 * Build the element id that links a tsconfig.json key to its editor, so the preview and the option list agree on anchors.
 * @param path - Schema path (`include`, `compilerOptions.strict`) or section key (`compilerOptions`; empty for top-level fields).
 */
export function tsConfigGetAnchorId(path: string): string {
  return `tsconfig-${path === '' ? 'general' : path}`
}

/**
 * Tell whether a tsconfig.json key has an option editor or section to link to; array items and `paths` entries do not.
 * @param path - Dot-separated key path within tsconfig.json.
 */
export function tsConfigHasAnchor(path: string): boolean {
  const isOption = tsConfigGetEntry(path) !== undefined && schemaPropertiesByPath.has(path)
  return isOption || tsConfigSections.some((section) => section.path === path)
}

/**
 * Read the finite choices of an array option's items, such as the names accepted by `lib`.
 * @param schema - JSON Schema definition of the option.
 */
function getItemChoices(schema: JsonValue): SchemaChoice[] | undefined {
  if (!jsonIsObject(schema)) return undefined
  if (schema.type === 'array') return schema.items === undefined ? undefined : schemaGetChoices(schema.items)

  const variants = Array.isArray(schema.anyOf) ? schema.anyOf : schema.oneOf
  return Array.isArray(variants) ? variants.map(getItemChoices).find((choices) => choices !== undefined) : undefined
}

/**
 * Map each option's converted values back to the schema spelling that produced them, so the UI can show values held in
 * {@link TsConfig}. Aliases (such as `es6` and `es2015`) convert to the same value, so the first schema spelling wins.
 * @param section - Section holding the option.
 * @param name - Option name.
 * @param choices - Schema choices of the option, or of its array items.
 * @param isItem - Whether the choices describe array items rather than the whole value.
 */
function getSchemaSpellings(section: TsConfigOptionSection, name: string, choices: SchemaChoice[], isItem: boolean): Map<string, string | number> {
  const spellings = new Map<string, string | number>()

  for (const { value } of choices) {
    if (typeof value !== 'string' && typeof value !== 'number') continue

    const { config, errors } = tsConfigParseJson({ [section]: { [name]: isItem ? [value] : value } })
    const converted = config[section]?.[name]
    const compiled = isItem ? (Array.isArray(converted) ? converted[0] : undefined) : converted
    if (errors.length > 0 || compiled === undefined) continue

    const key = tsConfigSerializeOptionValue(compiled)
    if (!spellings.has(key)) spellings.set(key, value)
  }

  return spellings
}

const schemaSpellings = new Map(
  tsConfigSections.flatMap(({ properties }) =>
    properties.flatMap((property): [string, Map<string, string | number>][] => {
      const entry = tsConfigGetEntry(property.path)
      if (entry?.kind !== 'option') return []

      const choices = schemaGetChoices(property.schema)
      if (choices !== undefined) return [[property.path, getSchemaSpellings(entry.section, entry.name, choices, false)]]

      const itemChoices = getItemChoices(property.schema)
      return itemChoices === undefined ? [] : [[property.path, getSchemaSpellings(entry.section, entry.name, itemChoices, true)]]
    }),
  ),
)

/**
 * Identify the parsed config file TypeScript may attach under `configFile`, which has no tsconfig.json spelling.
 * @param value - Option value to inspect.
 */
function isTsConfigSourceFile(value: OptionValue): value is TsTypes.TsConfigSourceFile {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && 'fileName' in value && 'statements' in value
}

/**
 * Identify lists of plain values (such as `lib` or `types`), which can be sorted without changing their meaning to readers.
 * @param value - tsconfig.json option value to inspect.
 */
function isPrimitiveList(value: TsTypes.CompilerOptionsValue): value is (string | number)[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string' || typeof item === 'number')
}

/**
 * Spell one option value as it is written in tsconfig.json.
 * @param path - Schema path of the option, such as `compilerOptions.target`.
 * @param value - Value held in {@link TsConfig}.
 */
function getOptionJson(path: string, value: OptionValue): TsTypes.CompilerOptionsValue {
  if (isTsConfigSourceFile(value)) return undefined

  const spellings = schemaSpellings.get(path)
  if (spellings === undefined) return value

  if (typeof value === 'string' || typeof value === 'number') return spellings.get(tsConfigSerializeOptionValue(value)) ?? value

  if (Array.isArray(value) && value.every((item): item is string => typeof item === 'string')) {
    return value.map((item) => spellings.get(tsConfigSerializeOptionValue(item)) ?? item)
  }

  return value
}

// lists TypeScript reads in order: module suffixes are tried first to last, and type roots are searched first to last
const orderedListPaths = new Set(['compilerOptions.moduleSuffixes', 'compilerOptions.typeRoots'])

/**
 * Spell an option section as written in tsconfig.json, with options and order-free plain-value lists in alphabetical order.
 * @param section - Section key.
 * @param options - Section options held in {@link TsConfig}.
 * @returns The spelled section, or undefined when no option is set.
 */
function toSectionJson(section: TsConfigOptionSection, options: { [option: string]: OptionValue } | undefined): TsConfigSectionJson | undefined {
  if (options === undefined) return undefined

  const entries = Object.entries(options)
    .toSorted(([left], [right]) => labelCollator.compare(left, right))
    .flatMap(([name, value]): [string, TsTypes.CompilerOptionsValue][] => {
      const path = `${section}.${name}`
      const json = getOptionJson(path, value)
      if (json === undefined) return []

      const isSortable = isPrimitiveList(json) && !orderedListPaths.has(path)
      return [[name, isSortable ? json.toSorted((left, right) => labelCollator.compare(String(left), String(right))) : json]]
    })

  return entries.length === 0 ? undefined : Object.fromEntries(entries)
}

/**
 * Sort a list of globs or file names; their order carries no meaning.
 * @param values - List to sort.
 */
function sortStrings(values: string[] | undefined): string[] | undefined {
  return values?.toSorted((left, right) => labelCollator.compare(left, right))
}

/**
 * Spell {@link TsConfig} as tsconfig.json contents, with keys and order-free lists in alphabetical order. `extends` and
 * `references` keep their order, since it decides precedence and build order.
 * @param config - Config to spell.
 */
export function tsConfigToJson(config: TsConfig): TsConfigJson {
  return {
    buildOptions: toSectionJson('buildOptions', config.buildOptions),
    compileOnSave: config.compileOnSave,
    compilerOptions: toSectionJson('compilerOptions', config.compilerOptions),
    exclude: sortStrings(config.exclude),
    extends: config.extends,
    files: sortStrings(config.files),
    include: sortStrings(config.include),
    references: config.references?.map(({ path, originalPath, prepend, circular }) => ({
      path: originalPath ?? path,
      ...(prepend === undefined ? {} : { prepend }),
      ...(circular === undefined ? {} : { circular }),
    })),
    typeAcquisition: toSectionJson('typeAcquisition', config.typeAcquisition),
    watchOptions: toSectionJson('watchOptions', config.watchOptions),
  }
}

/**
 * Read one entry's value from tsconfig.json contents.
 * @param json - tsconfig.json contents.
 * @param entry - Entry to read.
 */
export function tsConfigGetJsonValue(json: TsConfigJson, entry: TsConfigEntry): TsTypes.CompilerOptionsValue {
  return entry.kind === 'field' ? json[entry.field] : json[entry.section]?.[entry.name]
}

/**
 * Copy one top-level field from a converted config; copying the same key keeps value and key types matched.
 * @param target - Config receiving the field.
 * @param source - Config holding the new value (undefined when unsetting).
 * @param field - Field to copy.
 */
function copyField<Field extends TsConfigField>(target: TsConfig, source: TsConfig, field: Field): TsConfig {
  return { ...target, [field]: source[field] }
}

/**
 * Copy one section option from a converted config.
 * @param target - Config receiving the option.
 * @param source - Config holding the new value (undefined when unsetting).
 * @param section - Section holding the option.
 * @param name - Option name.
 */
function copyOption(target: TsConfig, source: TsConfig, section: TsConfigOptionSection, name: string): TsConfig {
  switch (section) {
    case 'buildOptions':
      return { ...target, buildOptions: { ...target.buildOptions, [name]: source.buildOptions?.[name] } }
    case 'compilerOptions':
      return { ...target, compilerOptions: { ...target.compilerOptions, [name]: source.compilerOptions?.[name] } }
    case 'typeAcquisition':
      return { ...target, typeAcquisition: { ...target.typeAcquisition, [name]: source.typeAcquisition?.[name] } }
    case 'watchOptions':
      return { ...target, watchOptions: { ...target.watchOptions, [name]: source.watchOptions?.[name] } }
  }
}

/**
 * Set one entry from its tsconfig.json spelling after TypeScript converts it, or unset it with undefined.
 * @param config - Current config.
 * @param entry - Entry to set.
 * @param value - Value as written in tsconfig.json, or undefined to unset the entry.
 * @returns The next config, or TypeScript's messages when it rejects the value.
 */
export function tsConfigSetValue(config: TsConfig, entry: TsConfigEntry, value: JsonValue | undefined): { config: TsConfig; errors: string[] } {
  const parsed =
    value === undefined
      ? { config: {}, errors: [] }
      : tsConfigParseJson(entry.kind === 'field' ? { [entry.field]: value } : { [entry.section]: { [entry.name]: value } })
  if (parsed.errors.length > 0) return { config, errors: parsed.errors }

  return {
    config: entry.kind === 'field' ? copyField(config, parsed.config, entry.field) : copyOption(config, parsed.config, entry.section, entry.name),
    errors: [],
  }
}

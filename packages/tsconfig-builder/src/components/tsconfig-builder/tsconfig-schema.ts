import { z } from 'zod'
import tsconfigSchema from './tsconfig.schema.json'

// fetch the schema at build time or runtime:
// https://json.schemastore.org/tsconfig
// const tsconfigSchema = await fetch("https://json.schemastore.org/tsconfig").then(res => res.json());

export const schemaJsonValue = z.json()

export type JsonValue = z.infer<typeof schemaJsonValue>

export type SchemaProperty = {
  path: string
  typeDefinition: string
  schema: JsonValue
  description: string
  markdownDescription?: string
  'x-intellij-html-description'?: string
}

export type SchemaChoice = {
  description?: string
  isDefault?: boolean
  value: JsonValue
}

/**
 * Identify JSON objects while excluding arrays and null.
 * @param value - Parsed JSON value to inspect.
 */
export function jsonIsObject(value: JsonValue | undefined): value is { [key: string]: JsonValue } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Parse user-entered JSON text without throwing on invalid input.
 * @param text - Raw JSON text to parse.
 * @returns The parsed value, or undefined when the text is not valid JSON.
 */
export function jsonParseValue(text: string): JsonValue | undefined {
  try {
    return schemaJsonValue.parse(JSON.parse(text))
  } catch {
    return undefined
  }
}

/**
 * Convert the supported JSON Schema type forms into a readable type definition.
 * @param value - JSON Schema property definition.
 */
export function schemaGetTypeDefinition(value: JsonValue): string {
  if (!jsonIsObject(value)) return 'JSON value'

  if (Array.isArray(value.enum)) {
    return value.enum.map((option) => JSON.stringify(option)).join(' | ')
  }

  const variants = Array.isArray(value.anyOf) ? value.anyOf : value.oneOf
  if (Array.isArray(variants)) {
    return [...new Set(variants.map(schemaGetTypeDefinition))].join(' | ')
  }

  if (value.type === 'array') {
    return value.items === undefined ? 'JSON value[]' : `${schemaGetTypeDefinition(value.items)}[]`
  }

  if (typeof value.type === 'string') return value.type

  if (Array.isArray(value.type)) {
    return value.type.filter((type): type is string => typeof type === 'string').join(' | ')
  }

  if (typeof value.$ref === 'string') return value.$ref

  return 'JSON value'
}

/**
 * Read finite choices and their optional descriptions from a JSON Schema definition.
 * @param schema - JSON Schema definition to inspect.
 * @param inheritedDefault - Default inherited from a union's enclosing schema.
 */
export function schemaGetChoices(schema: JsonValue, inheritedDefault?: JsonValue): SchemaChoice[] | undefined {
  if (!jsonIsObject(schema)) return undefined

  const defaultValue = schema.default === undefined ? inheritedDefault : schema.default

  if (Array.isArray(schema.enum)) {
    const descriptions = Array.isArray(schema.markdownEnumDescriptions) ? schema.markdownEnumDescriptions : schema.enumDescriptions

    return schema.enum.map((value, index) => ({
      value,
      description: Array.isArray(descriptions) && typeof descriptions[index] === 'string' ? descriptions[index] : undefined,
      isDefault: defaultValue !== undefined && JSON.stringify(value) === JSON.stringify(defaultValue),
    }))
  }

  const variants = Array.isArray(schema.oneOf) ? schema.oneOf : schema.anyOf
  if (!Array.isArray(variants)) return undefined

  const choices = variants.flatMap((variant): SchemaChoice[] => {
    if (!jsonIsObject(variant)) return []

    if (variant.const !== undefined) {
      return [
        {
          value: variant.const,
          description: typeof variant.description === 'string' ? variant.description : undefined,
          isDefault: defaultValue !== undefined && JSON.stringify(variant.const) === JSON.stringify(defaultValue),
        },
      ]
    }

    const nestedChoices = schemaGetChoices(variant, defaultValue)
    if (nestedChoices === undefined) return []

    const [nestedChoice] = nestedChoices
    if (
      nestedChoice !== undefined &&
      nestedChoices.length === 1 &&
      nestedChoice.description === undefined &&
      typeof variant.description === 'string'
    ) {
      return [{ ...nestedChoice, description: variant.description }]
    }

    return nestedChoices
  })

  return choices.length > 0 ? choices : undefined
}

/**
 * Format a schema choice for display beside its input.
 * @param value - JSON value represented by the choice.
 */
export function schemaGetChoiceLabel(value: JsonValue): string {
  return typeof value === 'string' ? value : (JSON.stringify(value) ?? 'null')
}

/**
 * Collect every named property found throughout a JSON Schema document.
 * @param value - Current parsed JSON Schema value.
 * @param parentPath - Property path inherited from the enclosing schema property.
 */
function collectSchemaProperties(value: JsonValue, parentPath: string[] = []): SchemaProperty[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => collectSchemaProperties(item, parentPath))
  }

  if (!jsonIsObject(value)) return []

  const properties = jsonIsObject(value.properties) ? value.properties : {}
  const propertyItems = Object.entries(properties).flatMap(([name, definition]) => {
    const path = [...parentPath, name]
    const description = jsonIsObject(definition) && typeof definition.description === 'string' ? definition.description : 'No description provided.'
    const markdownDescription =
      jsonIsObject(definition) && typeof definition.markdownDescription === 'string' ? definition.markdownDescription : undefined
    const intellijDescription =
      jsonIsObject(definition) && typeof definition['x-intellij-html-description'] === 'string'
        ? definition['x-intellij-html-description']
        : undefined

    return [
      {
        path: path.join('.'),
        typeDefinition: schemaGetTypeDefinition(definition),
        schema: definition,
        description,
        markdownDescription,
        'x-intellij-html-description': intellijDescription,
      },
      ...collectSchemaProperties(definition, path),
    ]
  })

  const nestedItems = Object.entries(value)
    .filter(([key]) => key !== 'properties')
    .flatMap(([, child]) => collectSchemaProperties(child, parentPath))

  return [...propertyItems, ...nestedItems]
}

/**
 * Match enum values with descriptions embedded in a Markdown bullet list.
 * @param values - Finite values supplied by the complementary schema definition.
 * @param markdownDescription - Documentation containing bullets headed by enum values.
 */
function getMarkdownEnumDescriptions(values: JsonValue[], markdownDescription: string): JsonValue[] | undefined {
  const lines = markdownDescription.split(/\r?\n/)
  const descriptions = values.map((value): JsonValue => {
    if (typeof value !== 'string') return null

    const prefix = `- \`${value}\``
    const line = lines.find((candidate) => candidate.startsWith(prefix))
    if (line === undefined) return null

    return line
      .slice(prefix.length)
      .replace(/^ \(the default\)/, '')
      .replace(/^:\s*/, '')
  })

  return descriptions.some((description) => typeof description === 'string' && description.length > 0) ? descriptions : undefined
}

/**
 * Combine duplicate watch settings so type metadata and richer documentation render together.
 * @param properties - Schema properties collected from every definition.
 */
function mergeComplementaryWatchOptions(properties: SchemaProperty[]): SchemaProperty[] {
  const compilerPrefix = 'compilerOptions.'
  const watchPrefix = 'watchOptions.'
  const compilerOptions = new Map(
    properties
      .filter((property) => property.path.startsWith(compilerPrefix) && !property.path.slice(compilerPrefix.length).includes('.'))
      .map((property) => [property.path.slice(compilerPrefix.length), property]),
  )
  const sharedOptionNames = new Set(
    properties
      .filter((property) => property.path.startsWith(watchPrefix) && !property.path.slice(watchPrefix.length).includes('.'))
      .map((property) => property.path.slice(watchPrefix.length))
      .filter((name) => compilerOptions.has(name)),
  )

  return properties.flatMap((property): SchemaProperty[] => {
    if (property.path.startsWith(compilerPrefix) && sharedOptionNames.has(property.path.slice(compilerPrefix.length))) return []
    if (!property.path.startsWith(watchPrefix)) return [property]

    const optionName = property.path.slice(watchPrefix.length)
    const complementaryProperty = compilerOptions.get(optionName)
    if (complementaryProperty === undefined || !jsonIsObject(complementaryProperty.schema) || !jsonIsObject(property.schema)) {
      return [property]
    }

    const mergedSchema = { ...complementaryProperty.schema, ...property.schema }
    const markdownDescription = typeof mergedSchema.markdownDescription === 'string' ? mergedSchema.markdownDescription : undefined
    const enumDescriptions =
      Array.isArray(mergedSchema.enum) && markdownDescription !== undefined
        ? getMarkdownEnumDescriptions(mergedSchema.enum, markdownDescription)
        : undefined
    const schema = enumDescriptions === undefined ? mergedSchema : { ...mergedSchema, markdownEnumDescriptions: enumDescriptions }

    return [
      {
        ...property,
        schema,
        typeDefinition: schemaGetTypeDefinition(schema),
      },
    ]
  })
}

const schemaProperties = mergeComplementaryWatchOptions(collectSchemaProperties(schemaJsonValue.parse(tsconfigSchema)))

// numeric so `es5` precedes `es2015`; base sensitivity so `Webworker` and `WebWorker` sort together
export const labelCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/** Every documented option, indexed by its dot-separated path (`include`, `compilerOptions.strict`, ...). */
export const schemaPropertiesByPath = new Map(schemaProperties.map((property) => [property.path, property]))

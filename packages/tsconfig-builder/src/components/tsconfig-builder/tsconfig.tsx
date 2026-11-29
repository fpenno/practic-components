import { createContext, Fragment, use, useState, type CSSProperties, type ReactNode } from 'react'
import type { Components } from 'react-markdown'
import { appChromeStyle } from '@practic/bui/app'
import { Button, Checkbox, CheckboxGroup, Collapsible, Fieldset, Input, NumberField, Radio, RadioGroup } from '@practic/bui'
import { ButtonCopy, MarkdownContent, markdownCodeComponents } from '@practic/bui/widgets'
import type * as TsTypes from 'typescript'
import * as TsParams from 'typescript'
import {
  tsConfigGetAnchorId,
  tsConfigGetEntry,
  tsConfigGetJsonValue,
  tsConfigHasAnchor,
  tsConfigSerializeOptionValue,
  tsConfigSetValue,
  tsConfigToJson,
  type TsConfig,
  type TsConfigJson,
} from './tsconfig-convert'
import {
  schemaGetChoiceLabel,
  schemaGetChoices,
  schemaGetTypeDefinition,
  jsonIsObject,
  labelCollator,
  jsonParseValue,
  schemaPropertiesByPath,
  type JsonValue,
  type SchemaChoice,
  type SchemaProperty,
} from './tsconfig-schema'

export { TsParams }
export type { TsTypes }

type TsConfigBuilderContextValue = {
  config: TsConfig
  /** The config spelled as tsconfig.json, shared so every part reads the same spelling. */
  json: TsConfigJson
  setConfig: (config: TsConfig) => void
  /** Paths of the options whose disclosure is open. */
  openPaths: ReadonlySet<string>
  setOptionOpen: (path: string, open: boolean) => void
}

type TsConfigOptionContextValue = {
  property: SchemaProperty
  /** The option's current value, spelled as in tsconfig.json so it can be matched against the schema. */
  value: TsTypes.CompilerOptionsValue
  /**
   * Store a tsconfig.json value after TypeScript converts it, or unset the option with undefined. A value TypeScript
   * rejects is not stored, and its diagnostic becomes the option's error.
   */
  setValue: (value: JsonValue | undefined) => void
  /** Why the last edit was rejected, until a later edit is accepted. */
  error: string | undefined
  /** Reports an edit rejected before it reached TypeScript, such as text that is not JSON. */
  setError: (error: string) => void
  /** Whether the option's disclosure is open. */
  open: boolean
  setOpen: (open: boolean) => void
}

const TsConfigBuilderContext = createContext<TsConfigBuilderContextValue | null>(null)
const TsConfigOptionContext = createContext<TsConfigOptionContextValue | null>(null)

/**
 * Read the config shared by `TsConfigBuilder.Root`, failing loudly when a part is rendered outside it.
 */
function useTsConfigBuilder(): TsConfigBuilderContextValue {
  const context = use(TsConfigBuilderContext)
  if (context === null) throw new Error('TsConfigBuilder parts must be rendered inside <TsConfigBuilder.Root>.')
  return context
}

/**
 * Read the option scoped by `TsConfigBuilder.Option`, failing loudly when a part is rendered outside it.
 */
function useTsConfigOption(): TsConfigOptionContextValue {
  const context = use(TsConfigOptionContext)
  if (context === null) throw new Error('TsConfigBuilder option parts must be rendered inside <TsConfigBuilder.Option>.')
  return context
}

// shared by every value editor so fields line up across options; themes style the parts, so only layout and the code
// font are set here, inline where the part's theme rules would otherwise take precedence over utility classes
const legendClass = 'text-xs text-slate-500 dark:text-slate-400'
const textFieldClass = 'w-full font-mono text-[13px]'
const fieldsetStyle: CSSProperties = { minWidth: 0 }

// Code is highlighted in the docs; every other element keeps `MarkdownContent`'s styling
const markdownComponents: Components = {
  ...markdownCodeComponents,
  pre({ children }) {
    // the highlighted code takes the block's spacing and background, as plain code does
    return <pre className='my-2 overflow-x-auto rounded-md bg-slate-50 dark:bg-white/5 p-3 text-[13px]'>{children}</pre>
  },
}

type SchemaValueControlProps = {
  defaultValue?: JsonValue
  name: string
  schema: JsonValue
}

type SchemaChoicesProps = {
  choices: SchemaChoice[]
  multiple?: boolean
  name: string
}

/**
 * Render finite schema choices as radios or multi-selection checkboxes bound to the current option.
 * @param props - Component properties.
 * @param props.choices - Values and optional descriptions to render.
 * @param props.multiple - Whether more than one value may be selected.
 * @param props.name - Form field name shared by the inputs.
 */
function SchemaChoices({ choices, multiple = false, name }: SchemaChoicesProps) {
  const { value, setValue } = useTsConfigOption()
  const selectedValues = multiple ? (Array.isArray(value) ? value : []) : value === undefined ? [] : [value]
  const selectedKeys = selectedValues.map(tsConfigSerializeOptionValue)
  const sortedChoices = choices.toSorted((left, right) => labelCollator.compare(schemaGetChoiceLabel(left.value), schemaGetChoiceLabel(right.value)))
  // described choices need full rows; a false/true pair sits side by side; long bare lists (such as `lib`) flow into columns
  const layoutStyle: CSSProperties = choices.some((choice) => choice.description !== undefined)
    ? { display: 'grid', gap: '0.25rem' }
    : choices.length === 2
      ? { display: 'flex', gap: '1.5rem' }
      : { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(11rem, 1fr))', columnGap: '0.75rem' }

  const items = sortedChoices.map(({ description, isDefault = false, value: choiceValue }) => {
    const serializedValue = tsConfigSerializeOptionValue(choiceValue)
    const label = schemaGetChoiceLabel(choiceValue)

    return (
      <label
        key={serializedValue}
        className='flex cursor-pointer items-baseline gap-2 py-0.5'
      >
        {multiple ? (
          <Checkbox.Root value={serializedValue}>
            <Checkbox.Indicator />
          </Checkbox.Root>
        ) : (
          <Radio.Root value={serializedValue}>
            <Radio.Indicator />
          </Radio.Root>
        )}
        {isDefault ? <mark className='rounded bg-blue-50 dark:bg-blue-950 px-1 text-blue-700 dark:text-blue-300'>{label} (default)</mark> : label}
        {description === undefined ? null : <span className='text-slate-500 dark:text-slate-400'> — {description}</span>}
      </label>
    )
  })

  return (
    <Fieldset.Root style={fieldsetStyle}>
      <Fieldset.Legend className={legendClass}>Possible values</Fieldset.Legend>
      {multiple ? (
        <CheckboxGroup
          aria-label={name}
          value={selectedKeys}
          // the list keeps the choices' order, whatever order they were ticked in
          onValueChange={(keys) =>
            setValue(sortedChoices.filter((choice) => keys.includes(tsConfigSerializeOptionValue(choice.value))).map((choice) => choice.value))
          }
          style={layoutStyle}
        >
          {items}
        </CheckboxGroup>
      ) : (
        <RadioGroup
          aria-label={name}
          value={selectedKeys[0] ?? ''}
          onValueChange={(key) => {
            const choice = sortedChoices.find((candidate) => tsConfigSerializeOptionValue(candidate.value) === key)
            if (choice) setValue(choice.value)
          }}
          style={layoutStyle}
        >
          {items}
        </RadioGroup>
      )}
    </Fieldset.Root>
  )
}

/** How a text control spells its value: a plain string, a list with one string per line, or free-form JSON. */
type SchemaTextFormat = 'string' | 'lines' | 'json'

// a line holding only `""` stands for an empty string, which `moduleSuffixes` uses and a blank line cannot express
const EMPTY_STRING_LINE = '""'

/**
 * Identify string lists, the values the line editor can show.
 * @param value - Option value as written in tsconfig.json.
 */
function isStringList(value: TsTypes.CompilerOptionsValue): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

/**
 * Spell an option value as text in the given format.
 * @param value - Option value as written in tsconfig.json.
 * @param format - How the control spells values.
 */
function formatText(value: TsTypes.CompilerOptionsValue, format: SchemaTextFormat): string {
  if (format === 'string') return typeof value === 'string' ? value : ''
  if (format === 'lines') return isStringList(value) ? value.map((item) => (item === '' ? EMPTY_STRING_LINE : item)).join('\n') : ''
  return value === undefined ? '' : JSON.stringify(value, null, 2)
}

/**
 * Read edited text back as a value in the given format.
 * @param input - Trimmed, non-empty text from the control.
 * @param format - How the control spells values.
 * @returns The value, or undefined when JSON text does not parse.
 */
function parseText(input: string, format: SchemaTextFormat): JsonValue | undefined {
  if (format === 'string') return input
  if (format === 'json') return jsonParseValue(input)

  return input
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .map((line) => (line === EMPTY_STRING_LINE ? '' : line))
}

type SchemaTextControlProps = {
  name: string
  placeholder?: string
  format?: SchemaTextFormat
}

/**
 * Edit strings, string lists (one item per line), and free-form JSON as text, committing on blur so partial input never
 * reaches TypeScript's validation.
 * @param props - Component properties.
 * @param props.name - Form field name for the schema property.
 * @param props.placeholder - Example shape shown while the value is unset.
 * @param props.format - How the value is spelled; anything but `string` is edited in a textarea.
 */
function SchemaTextControl({ format = 'string', ...props }: SchemaTextControlProps) {
  const text = formatText(useTsConfigOption().value, format)

  // remount when the stored value changes elsewhere (such as a reset) so the draft follows it
  return (
    <SchemaTextDraft
      key={text}
      {...props}
      format={format}
      text={text}
    />
  )
}

/**
 * Hold the text being edited for a {@link SchemaTextControl} until it loses focus.
 * @param props - Component properties.
 * @param props.name - Form field name for the schema property.
 * @param props.placeholder - Example shape shown while the value is unset.
 * @param props.format - How the value is spelled.
 * @param props.text - The stored value, spelled in the format, which the draft starts from.
 */
function SchemaTextDraft({ name, placeholder, format = 'string', text }: SchemaTextControlProps & { text: string }) {
  const { setValue, setError } = useTsConfigOption()
  const [draft, setDraft] = useState(text)

  /**
   * Validate and store the edited text when the field loses focus.
   */
  const commit = () => {
    const input = draft.trim()
    const nextValue = input === '' ? undefined : parseText(input, format)
    if (input !== '' && nextValue === undefined) return setError('Enter valid JSON.')
    setValue(nextValue)
  }

  return (
    <Input
      name={name}
      aria-label={`Value for ${name}`}
      placeholder={placeholder}
      value={draft}
      onValueChange={setDraft}
      onBlur={commit}
      className={textFieldClass}
      // lists keep one item per line and scroll once they outgrow the field
      style={format === 'string' ? undefined : { maxHeight: '15rem', minHeight: '5rem', resize: 'vertical', overflow: 'auto' }}
      render={format === 'string' ? undefined : <textarea wrap={format === 'lines' ? 'off' : undefined} />}
    />
  )
}

/**
 * Render a value editor suited to a JSON Schema property's supported values.
 * @param props - Component properties.
 * @param props.defaultValue - Default inherited from an enclosing union schema.
 * @param props.name - Form field name for the schema property.
 * @param props.schema - JSON Schema definition that describes the value.
 */
function SchemaValueControl({ defaultValue: inheritedDefault, name, schema }: SchemaValueControlProps) {
  const { value, setValue } = useTsConfigOption()
  if (!jsonIsObject(schema)) return null

  const defaultValue = schema.default === undefined ? inheritedDefault : schema.default
  const choices = schemaGetChoices(schema, defaultValue)
  if (Array.isArray(schema.enum) && choices !== undefined) {
    return (
      <SchemaChoices
        choices={choices}
        name={name}
      />
    )
  }

  const allVariants = Array.isArray(schema.anyOf) ? schema.anyOf : schema.oneOf
  if (Array.isArray(allVariants)) {
    // TypeScript converts `null` to an unset option, which Reset already covers
    const variants = allVariants.filter((variant) => !(jsonIsObject(variant) && variant.type === 'null'))
    const [onlyVariant] = variants

    if (onlyVariant !== undefined && variants.length === 1) {
      return (
        <SchemaValueControl
          defaultValue={defaultValue}
          name={name}
          schema={onlyVariant}
        />
      )
    }

    return (
      <Fieldset.Root style={{ ...fieldsetStyle, display: 'grid', gap: '0.5rem' }}>
        <Fieldset.Legend className={legendClass}>Possible values</Fieldset.Legend>
        {variants.map((variant) => {
          const typeDefinition = schemaGetTypeDefinition(variant)

          return (
            <label
              key={JSON.stringify(variant)}
              className='grid gap-1 font-mono text-xs text-slate-500 dark:text-slate-400'
            >
              {typeDefinition}
              <SchemaValueControl
                defaultValue={defaultValue}
                name={name}
                schema={variant}
              />
            </label>
          )
        })}
      </Fieldset.Root>
    )
  }

  if (schema.type === 'boolean') {
    return (
      <SchemaChoices
        choices={[
          { value: true, isDefault: defaultValue === true },
          { value: false, isDefault: defaultValue === false },
        ]}
        name={name}
      />
    )
  }

  if (schema.type === 'number' || schema.type === 'integer') {
    return (
      <NumberField.Root
        name={name}
        value={typeof value === 'number' ? value : null}
        // integers step and round; other numbers step by one but keep what is typed
        format={{ useGrouping: false, maximumFractionDigits: schema.type === 'integer' ? 0 : 20 }}
        onValueChange={(next) => setValue(next ?? undefined)}
      >
        <NumberField.Group>
          <NumberField.Decrement aria-label={`Decrease ${name}`}>−</NumberField.Decrement>
          <NumberField.Input
            aria-label={`Value for ${name}`}
            className='font-mono text-[13px]'
          />
          <NumberField.Increment aria-label={`Increase ${name}`}>+</NumberField.Increment>
        </NumberField.Group>
      </NumberField.Root>
    )
  }

  if (schema.type === 'string') return <SchemaTextControl name={name} />

  if (schema.type === 'null') return <output>null</output>

  if (schema.type === 'array') {
    const itemChoices = schema.items === undefined ? undefined : schemaGetChoices(schema.items)

    if (itemChoices !== undefined) {
      return (
        <SchemaChoices
          choices={itemChoices}
          multiple
          name={name}
        />
      )
    }

    const hasStringItems = jsonIsObject(schema.items) && schema.items.type === 'string'

    return (
      <SchemaTextControl
        name={name}
        placeholder={hasStringItems ? 'One item per line' : '[]'}
        format={hasStringItems ? 'lines' : 'json'}
      />
    )
  }

  if (schema.type === 'object') {
    return (
      <SchemaTextControl
        name={name}
        placeholder='{}'
        format='json'
      />
    )
  }

  return (
    <SchemaTextControl
      name={name}
      placeholder='JSON value'
      format='json'
    />
  )
}

type TsConfigBuilderRootProps = {
  /** Current tsconfig.json contents; options present here are preset in the UI. */
  config: TsConfig
  /** Receives the complete next config on every change. */
  setConfig: (config: TsConfig) => void
  children: ReactNode
}

/**
 * Share a controlled config, and its tsconfig.json spelling, with every builder part rendered inside it.
 * @param props - Component properties.
 * @param props.config - Current tsconfig.json contents.
 * @param props.setConfig - Receives the complete next config on every change.
 * @param props.children - Builder parts composing the UI.
 */
function TsConfigBuilderRoot({ config, setConfig, children }: TsConfigBuilderRootProps) {
  const [openPaths, setOpenPaths] = useState<ReadonlySet<string>>(() => new Set())

  /**
   * Open or close one option's disclosure.
   * @param path - Dot-separated schema path of the option.
   * @param open - Whether it should be open.
   */
  const setOptionOpen = (path: string, open: boolean) =>
    setOpenPaths((current) => {
      if (current.has(path) === open) return current
      const next = new Set(current)
      if (open) next.add(path)
      else next.delete(path)
      return next
    })

  // uischema={uischema}
  return (
    <TsConfigBuilderContext value={{ config, json: tsConfigToJson(config), setConfig, openPaths, setOptionOpen }}>{children}</TsConfigBuilderContext>
  )
}

/**
 * Scope the option parts rendered inside it to one schema option, converting edits through TypeScript before storing them.
 * @param props - Component properties.
 * @param props.path - Dot-separated schema path, such as `include` or `compilerOptions.strict`.
 * @param props.children - Option parts composing this option's UI.
 */
function TsConfigBuilderOption({ path, children }: { path: string; children: ReactNode }) {
  const { config, json, setConfig, openPaths, setOptionOpen } = useTsConfigBuilder()
  const [error, setError] = useState<string>()
  const property = schemaPropertiesByPath.get(path)
  const entry = tsConfigGetEntry(path)
  if (property === undefined || entry === undefined) throw new Error(`Unsupported tsconfig option "${path}".`)

  /**
   * Convert a tsconfig.json value with TypeScript and store the result, rejecting values TypeScript reports as invalid.
   * @param nextValue - Value as written in tsconfig.json, or undefined to unset the option.
   */
  const setValue = (nextValue: JsonValue | undefined) => {
    const next = tsConfigSetValue(config, entry, nextValue)
    if (next.errors.length > 0) return setError(next.errors.join('\n'))

    setError(undefined)
    setConfig(next.config)
  }

  return (
    <TsConfigOptionContext
      value={{
        property,
        value: tsConfigGetJsonValue(json, entry),
        setValue,
        error,
        setError,
        open: openPaths.has(path),
        setOpen: (open) => setOptionOpen(path, open),
      }}
    >
      {children}
    </TsConfigOptionContext>
  )
}

/**
 * Show and hide the option's content, opened from the preview's links too. It is marked with `data-set` while the option
 * has a value, so layouts can highlight set options.
 * @param props - Collapsible root props, spread onto the root.
 */
function TsConfigBuilderOptionDisclosure(props: Omit<Collapsible.Root.Props, 'open' | 'defaultOpen' | 'onOpenChange'>) {
  const { value, open, setOpen } = useTsConfigOption()

  return (
    <Collapsible.Root
      {...props}
      data-set={value !== undefined || undefined}
      open={open}
      onOpenChange={setOpen}
    />
  )
}

/**
 * Report why TypeScript, or the JSON parser, rejected the option's last edit.
 */
function TsConfigBuilderOptionError() {
  const { error } = useTsConfigOption()
  if (error === undefined) return null

  return (
    <p
      role='alert'
      className='m-0 text-xs whitespace-pre-wrap text-red-600 dark:text-red-400'
    >
      {error}
    </p>
  )
}

/**
 * Show the option's path and accepted type.
 */
function TsConfigBuilderOptionLabel() {
  const { property } = useTsConfigOption()

  return (
    <code className='font-mono text-[13px] wrap-anywhere'>
      {property.path}: <span className='text-slate-500 dark:text-slate-400'>{property.typeDefinition}</span>
    </code>
  )
}

/**
 * Render the editor matching the option's schema, bound to its config value.
 */
function TsConfigBuilderOptionControl() {
  const { property } = useTsConfigOption()

  return (
    <SchemaValueControl
      name={property.path}
      schema={property.schema}
    />
  )
}

/**
 * Unset the option so TypeScript falls back to its default.
 */
function TsConfigBuilderOptionReset() {
  const { value, setValue } = useTsConfigOption()

  return (
    <Button
      disabled={value === undefined}
      onClick={() => setValue(undefined)}
    >
      Reset
    </Button>
  )
}

/**
 * Render the option's schema documentation, preferring its Markdown description.
 */
function TsConfigBuilderOptionDocs() {
  const { property } = useTsConfigOption()

  return <MarkdownContent components={markdownComponents}>{property.markdownDescription ?? property.description}</MarkdownContent>
}

/**
 * Render one tsconfig.json key, linking it to its option editor when one exists.
 * @param props - Component properties.
 * @param props.name - Key as written in the file.
 * @param props.path - Dot-separated key path, or undefined inside values without editors (array items, `paths` entries).
 */
function JsonPreviewKey({ name, path }: { name: string; path: string | undefined }) {
  const { setOptionOpen } = useTsConfigBuilder()
  const label = JSON.stringify(name)
  if (path === undefined || !tsConfigHasAnchor(path)) return <span className='text-slate-900 dark:text-slate-100'>{label}</span>

  const anchorId = tsConfigGetAnchorId(path)

  return (
    <a
      href={`#${anchorId}`}
      className='text-slate-900 dark:text-slate-100 underline decoration-slate-300 dark:decoration-slate-600 underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300 hover:decoration-blue-600'
      // open a collapsed option before the browser scrolls to it; the link's own navigation does the scrolling
      onClick={() => setOptionOpen(path, true)}
    >
      {label}
    </a>
  )
}

/**
 * Render a JSON value laid out like `JSON.stringify(value, null, 2)`, with linked keys and colored primitives.
 * @param props - Component properties.
 * @param props.value - Value to render.
 * @param props.path - Key path of the value, or undefined below values that have no editors of their own.
 * @param props.indent - Indentation of the line holding the value.
 */
function JsonPreviewValue({ value, path, indent }: { value: JsonValue; path: string | undefined; indent: string }): ReactNode {
  const childIndent = `${indent}  `

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'

    return (
      <>
        {'[\n'}
        {value.map((item, index) => (
          <Fragment key={tsConfigSerializeOptionValue(item)}>
            {childIndent}
            <JsonPreviewValue
              value={item}
              path={undefined}
              indent={childIndent}
            />
            {index < value.length - 1 ? ',\n' : '\n'}
          </Fragment>
        ))}
        {indent}]
      </>
    )
  }

  if (jsonIsObject(value)) {
    const entries = Object.entries(value)
    if (entries.length === 0) return '{}'

    return (
      <>
        {'{\n'}
        {entries.map(([key, child], index) => {
          const childPath = path === undefined ? undefined : path === '' ? key : `${path}.${key}`

          return (
            <Fragment key={key}>
              {childIndent}
              <JsonPreviewKey
                name={key}
                path={childPath}
              />
              {': '}
              <JsonPreviewValue
                value={child}
                path={childPath}
                indent={childIndent}
              />
              {index < entries.length - 1 ? ',\n' : '\n'}
            </Fragment>
          )
        })}
        {indent}
        {'}'}
      </>
    )
  }

  return (
    <span className={typeof value === 'string' ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-300'}>
      {JSON.stringify(value)}
    </span>
  )
}

/**
 * Preview the config as it would be written in tsconfig.json; each key links to the editor of its option.
 */
function TsConfigBuilderOutput() {
  const { json } = useTsConfigBuilder()
  // serializing first drops unset (undefined) entries exactly as the written file would
  const text = JSON.stringify(json, null, 2)
  const document = jsonParseValue(text) ?? {}

  return (
    <div className='relative'>
      <div className='absolute top-3 right-3'>
        <ButtonCopy
          text={text}
          labels={{ idle: 'Copy', copied: 'Copied', failed: 'Copy failed' }}
          // floats over the code, so it wears the header's material
          style={appChromeStyle}
        />
      </div>
      <pre className='m-0 overflow-x-auto bg-slate-50 dark:bg-white/5 p-4 font-mono text-[13px] leading-relaxed text-slate-900 dark:text-slate-100'>
        <code>
          <JsonPreviewValue
            value={document}
            path=''
            indent=''
          />
        </code>
      </pre>
    </div>
  )
}

/**
 * Compose a visual tsconfig.json editor from the official tsconfig schema and its documentation.
 */
export const TsConfigBuilder = Object.assign(
  {},
  {
    Root: TsConfigBuilderRoot,
    Option: TsConfigBuilderOption,
    OptionDisclosure: TsConfigBuilderOptionDisclosure,
    OptionError: TsConfigBuilderOptionError,
    OptionLabel: TsConfigBuilderOptionLabel,
    OptionControl: TsConfigBuilderOptionControl,
    OptionReset: TsConfigBuilderOptionReset,
    OptionDocs: TsConfigBuilderOptionDocs,
    Output: TsConfigBuilderOutput,
  },
)

export type { TsConfigBuilderRootProps }

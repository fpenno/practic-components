import {
  themeCssApplyEdits,
  themeCssGetRuleVariables,
  themeCssIsValidDeclaration,
  themeCssParse,
  themeCssParseBody,
  themeCssRequiresTailwind,
  themeCssSerialize,
  type ThemeCssNode,
  type ThemeCssEdits,
} from '@practic/bui/lib'
import { useConfirm } from '@practic/bui/app'
import { widgetOverride, type WidgetOverrides } from '@practic/bui/lib'
import { Button, Collapsible, Input } from '@practic/bui'
import { ButtonCopy, ButtonDownload, SuggestInput, CtrlSelectValue, type ButtonCopyLabels } from '@practic/bui/widgets'
import { CssValuePanel, cssValueLoadTypes, TailwindClassField, type TailwindListClasses, type CssValueKind } from '@practic/bui/widgets/css'
import { Persist, type PersistKeys } from '@practic/persist'
import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import {
  themeBuiltins,
  themeCheckNewSelector,
  themeCheckFile,
  themeEditCss,
  themeGetTokens,
  themeTemplateSelectors,
  type ThemeEditorTheme,
} from './themes'
import { themeEditorLabelsResolve, type ThemeEditorLabelsInput } from './labels-en'
import {
  themeEditorEditsFormat,
  themeEditorLoadedFormat,
  themeEditorThemeNameFormat,
  themeEditorValueKindsFormat,
  type ThemeEditorLoadedThemes,
  type ThemeEditorValueKindChoices,
} from './stored-formats'

/** A rule of the edited theme, or the commented scaffold of one, as the editor lists them. */
export type ThemeEditorRule = Extract<ThemeCssNode, { kind: 'scaffold' | 'rule' }>

/** One CSS declaration of a rule. */
export type ThemeEditorDeclaration = { property: string; value: string }

/** Every text the editor's parts show; English by default (`themeEditorLabelsEn`), any of them replaced through `labels`. */
export type ThemeEditorLabels = {
  /** Accessible name of the theme select. */
  theme: string
  load: string
  /** Removes a loaded theme. */
  removeTheme: string
  removeThemeTitle: (name: string) => string
  removeThemeDescription: string
  remove: string
  cancel: string
  copy: ButtonCopyLabels
  download: string
  /** Heading of the contract problems that kept a theme from loading. */
  loadRefused: (name: string) => string
  /** Accessible name of the new selector field. */
  newSelector: string
  addRule: string
  selectorTaken: string
  selectorUnknownPart: string
  /** Introduces the runtime variables Base UI sets on a rule's part. */
  baseUiSets: string
  themeTokens: string
  baseUiVariables: string
  /** Accessible name of a declaration's value field. */
  propertyValue: (property: string) => string
  removeProperty: (property: string) => string
  property: string
  propertyPlaceholder: string
  value: string
  valuePlaceholder: string
  add: string
  reset: string
  /** Comments a template rule back into its scaffold. */
  commentOut: string
  deleteRule: string
}

/** What the theme editor shares with its parts: the edited theme, its rules and edits, and the actions changing them. */
export type ThemeEditorContextValue = {
  labels: ThemeEditorLabels
  themeNames: string[]
  themeName: string
  setThemeName: (themeName: string) => void
  /** Commented scaffolds and active rules of the edited theme, in file order. */
  rules: ThemeEditorRule[]
  /** The edited theme file. */
  css: string
  edits: ThemeCssEdits
  /**
   * Sets a declaration on a selector, or removes it with `null`; unknown selectors become new rules. Values that would
   * corrupt the theme (braces, comment delimiters, a semicolon starting another declaration) are refused.
   *
   * @returns Whether the edit was applied.
   */
  setProperty: (selector: string, property: string, value: string | null) => boolean
  /** Discards a selector's edits, restoring it as the theme file has it. */
  resetRule: (selector: string) => void
  /** Comments a template rule back into its scaffold, or deletes any other rule. */
  removeRule: (selector: string) => void
  /** Creates an empty rule for a selector the theme lacks, placed after its part's selectors. */
  addRule: (selector: string) => void
  /** Loads the Tailwind classes the class field suggests and checks, if Tailwind is available. */
  listTailwindClasses?: TailwindListClasses
  /** Custom properties the theme's `:root` blocks define, which values can reference with `var()`. */
  tokens: string[]
  /** Kinds chosen in the value dialog, per selector and property, overriding detection. */
  valueKinds: ThemeEditorValueKindChoices
  setValueKind: (selector: string, property: string, kind: CssValueKind) => void
  /** The theme's `@apply` rules compiled to CSS, and the error of the latest compile when it failed. */
  tailwind: ThemeEditorTailwindOutput
  /**
   * Loads a theme file as the selected theme, with no edits, when it follows the theme contract; otherwise keeps the
   * current theme and reports why in `loadError`.
   *
   * @returns Whether the theme was loaded.
   */
  loadTheme: (theme: ThemeEditorTheme) => boolean
  /** Why the last theme offered to `loadTheme` was refused, until a theme loads. */
  loadError?: ThemeEditorLoadFailure
  /** Names of the themes loaded from code or a file, which can be removed again. */
  loadedThemeNames: string[]
  /** Drops a loaded theme and its edits from the list; a built-in theme it replaced comes back. */
  removeTheme: (name: string) => void
}

/** A theme `loadTheme` refused, and the contract problems found in it. */
type ThemeEditorLoadFailure = { name: string; messages: string[] }

/** Themes loaded from code or a file, by name; each load raises the revision, so its edits start afresh. */

/** What a rule's parts share: the rule, its declarations and utilities, and whether it was edited. */
export type ThemeEditorRuleContextValue = {
  rule: ThemeEditorRule
  /** CSS declarations, without the `@apply` utilities. */
  declarations: ThemeEditorDeclaration[]
  /** Tailwind utilities written as `@apply`, or an empty string. */
  apply: string
  /** Base UI runtime variables the rule's part exposes. */
  variables: string[]
  /** Whether the selector has a scaffold in `_template.css`. */
  isTemplate: boolean
  edited: boolean
}

/** The CSS Tailwind generated for the theme's `@apply` utilities, or the error it gave. */
export type ThemeEditorTailwindOutput = { css: string; error?: string }

/** The value kind chosen for each property, by selector. */
export type { ThemeEditorValueKindChoices } from './stored-formats'

/** Compiles theme rules that use `@apply` into plain CSS. */
type CompileTailwind = (rules: string) => Promise<string>

/** The edited theme, offered and reported as a file, as `Load` and `Download` handle it. */
type ThemeEditorStateProps = {
  /** Loads this theme as if it were opened in the UI: added under its name, selected, with no edits. */
  theme?: ThemeEditorTheme
  /** Receives the edited theme once on mount, then whenever it changes. */
  setTheme?: (theme: ThemeEditorTheme) => void
}

type ThemeEditorRootProps = PersistKeys &
  ThemeEditorStateProps & {
    /** Theme files by name; defaults to the package's built-in themes. */
    themes?: Record<string, string>
    /** Compiles the rules that use `@apply` for the preview; without it, `@apply` lines are ignored by the browser. */
    compileTailwind?: CompileTailwind
    /** Loads the classes the Tailwind class field suggests and checks; without it, the field is plain text. */
    listTailwindClasses?: TailwindListClasses
    /** Texts to show instead of the English ones; any of them. */
    labels?: ThemeEditorLabelsInput
    /** Editor parts and surrounding layout. */
    children: ReactNode
  }

const ThemeEditorContext = createContext<ThemeEditorContextValue | null>(null)
const ThemeEditorRuleContext = createContext<ThemeEditorRuleContextValue | null>(null)

const noEdits: ThemeCssEdits = {}
const noValueKinds: ThemeEditorValueKindChoices = {}
const noLoadedThemes: ThemeEditorLoadedThemes = {}
// values and selectors are code, so their fields use a monospace font
const codeFieldClass = 'min-w-0 font-mono text-xs'

let cssPropertyNames: string[] | undefined

/**
 * Lists the CSS properties the browser supports, read once from a computed style.
 */
function getCssPropertyNames() {
  cssPropertyNames ??= Array.from(getComputedStyle(document.documentElement)).sort()
  return cssPropertyNames
}

/**
 * Reads the editor state, failing clearly when a part is rendered outside `ThemeEditor.Root`. Parts of the caller's own
 * use it to read the theme (`rules`, `css`, `tokens`, `themeName`) and change it (`setProperty`, `addRule`, `loadTheme`
 * and the rest), through the same validation the built-in parts use.
 */
export function useThemeEditor(): ThemeEditorState {
  const context = use(ThemeEditorContext)
  if (!context) throw new Error('ThemeEditor parts must be rendered inside ThemeEditor.Root')
  return context
}

/**
 * Reads the rule a part belongs to, failing clearly when it is rendered outside `ThemeEditor.Rules`. Parts of the
 * caller's own, rendered for each rule, use it for the rule's selector, declarations, `@apply` classes and variables.
 */
export function useThemeEditorRule(): ThemeEditorRuleState {
  const rule = use(ThemeEditorRuleContext)
  if (!rule) throw new Error('ThemeEditor rule parts must be rendered inside ThemeEditor.Rules')
  return rule
}

/**
 * Compiles the theme's `@apply` rules whenever they change. Each compile is independent, so an unknown class only fails
 * that compile: the last successful output stays applied and the error is reported until the rules compile again.
 *
 * @param rules - The theme rules that use `@apply`, or an empty string when there are none.
 * @param compile - Compiler supplied to `ThemeEditor.Root`, if any.
 * @returns The compiled CSS and the current error.
 */
function useTailwindOutput(rules: string, compile: CompileTailwind | undefined): ThemeEditorTailwindOutput {
  const [result, setResult] = useState<ThemeEditorTailwindOutput & { rules: string }>({ rules: '', css: '' })

  useEffect(() => {
    if (!compile || !rules) return
    let current = true

    /**
     * Compiles the rules, ignoring results that arrive after newer rules replaced them.
     */
    const run = async () => {
      try {
        const css = await compile(rules)
        if (current) setResult({ rules, css })
      } catch (error) {
        if (current) setResult((previous) => ({ rules, css: previous.css, error: error instanceof Error ? error.message : String(error) }))
      }
    }

    void run()
    return () => {
      current = false
    }
  }, [compile, rules])

  // without `@apply` rules there is nothing to apply, whatever an earlier compile produced
  if (!compile || !rules) return { css: '' }
  return { css: result.css, error: result.rules === rules ? result.error : undefined }
}

/**
 * Provides the editor state, adding the compiled `@apply` rules, which need hooks of their own, and keeps the caller's
 * state in step: a `theme` given (or changed) is loaded unless it is already what the editor shows, and `setTheme`
 * hears the edited theme once on mount and after every change.
 *
 * @param props - Editor state and parts.
 */
function ThemeEditorProvider({
  value,
  compileTailwind,
  theme,
  setTheme,
  children,
}: ThemeEditorStateProps & {
  /** Editor state without the Tailwind output. */
  value: Omit<ThemeEditorContextValue, 'tailwind'>
  /** Compiler for the `@apply` rules, if any. */
  compileTailwind?: CompileTailwind
  /** Editor parts and surrounding layout. */
  children: ReactNode
}) {
  const appliedRules = value.rules
    .filter((rule) => rule.kind === 'rule' && themeCssRequiresTailwind(rule.raw))
    .map((rule) => rule.raw)
    .join('\n\n')
  const tailwind = useTailwindOutput(appliedRules, compileTailwind)
  const { themeName, css, loadTheme } = value
  // a load waiting to show, so the theme it replaces is not reported meanwhile
  const pendingRef = useRef<ThemeEditorTheme | null>(null)
  const reportedRef = useRef<ThemeEditorTheme | null>(null)

  /**
   * Loads a theme the caller offers, unless the editor already shows it, such as the theme it just reported.
   *
   * @param offered - Theme from the `theme` prop.
   */
  const loadOffered = useEffectEvent((offered: ThemeEditorTheme) => {
    // the file as the editor writes it, which can differ from the offered CSS in whitespace the parser normalizes
    const editedCss = themeEditCss(offered.css, noEdits)
    if (offered.name === themeName && (offered.css === css || editedCss === css)) return
    if (loadTheme(offered)) pendingRef.current = { name: offered.name, css: editedCss }
  })

  // keyed on the content rather than the object, so a theme written inline does not reload on every render
  const offeredName = theme?.name
  const offeredCss = theme?.css
  useEffect(() => {
    if (offeredName !== undefined && offeredCss !== undefined) loadOffered({ name: offeredName, css: offeredCss })
  }, [offeredName, offeredCss])

  useEffect(() => {
    const pending = pendingRef.current
    if (pending) {
      if (pending.name !== themeName || pending.css !== css) return
      pendingRef.current = null
    }
    const reported = reportedRef.current
    if (!setTheme || (reported?.name === themeName && reported.css === css)) return
    reportedRef.current = { name: themeName, css }
    setTheme({ name: themeName, css })
  }, [css, setTheme, themeName])

  return <ThemeEditorContext value={{ ...value, tailwind }}>{children}</ThemeEditorContext>
}

/**
 * Owns the selected theme and its edits. With `data-attr`, the selection persists under that attribute, each theme's
 * edits under `<data-attr>:<theme>`, and themes loaded from code or a file under `<data-attr>:loaded`; without it, all
 * stay local.
 *
 * @param props - Persistence keys, themes, state, and editor parts.
 */
function ThemeEditorRoot({
  'data-key': storeKey,
  'data-attr': storeAttr,
  themes = themeBuiltins,
  theme: offeredTheme,
  setTheme,
  compileTailwind,
  listTailwindClasses,
  labels,
  children,
}: ThemeEditorRootProps) {
  const [loadError, setLoadError] = useState<ThemeEditorLoadFailure>()

  return (
    <Persist.Root<ThemeEditorLoadedThemes>
      data-key={storeKey}
      data-attr={storeAttr && `${storeAttr}:loaded`}
      initialValue={noLoadedThemes}
      format={themeEditorLoadedFormat}
    >
      {({ value: loaded, setValue: setLoaded }) => {
        // a loaded theme takes the place of a theme of the same name
        const allThemes = { ...themes, ...Object.fromEntries(Object.entries(loaded).map(([name, entry]) => [name, entry.css])) }
        const themeNames = Object.keys(allThemes)
        const defaultThemeName = themeNames.includes('barebones') ? 'barebones' : (themeNames[0] ?? '')

        return (
          <Persist.Root
            data-key={storeKey}
            data-attr={storeAttr}
            initialValue={defaultThemeName}
            format={themeEditorThemeNameFormat}
          >
            {({ value: storedThemeName, setValue: setThemeName }) => {
              // a stored name may refer to a theme that no longer exists
              const themeName = allThemes[storedThemeName] === undefined ? defaultThemeName : storedThemeName
              const revision = loaded[themeName]?.revision
              // each load of a theme keeps its edits apart, so a theme loaded again starts with none
              const editsAttr = storeAttr && (revision === undefined ? `${storeAttr}:${themeName}` : `${storeAttr}:${themeName}@${revision}`)

              /**
               * Loads a theme file as the selected theme, when it follows the theme contract.
               *
               * @param theme - Theme to load.
               */
              const loadTheme = (theme: ThemeEditorTheme) => {
                const messages = themeCheckFile(theme)
                if (messages.length > 0) {
                  setLoadError({ name: theme.name, messages })
                  return false
                }
                setLoadError(undefined)
                setLoaded((current) => ({ ...current, [theme.name]: { css: theme.css, revision: (current[theme.name]?.revision ?? 0) + 1 } }))
                setThemeName(theme.name)
                return true
              }

              return (
                <Persist.Root<ThemeCssEdits>
                  key={`${themeName}@${revision ?? ''}`}
                  data-key={storeKey}
                  data-attr={editsAttr}
                  initialValue={noEdits}
                  format={themeEditorEditsFormat}
                >
                  {({ value: edits, setValue: setEdits }) => (
                    // kinds chosen in the value dialog stay beside the edits, out of the theme file
                    <Persist.Root<ThemeEditorValueKindChoices>
                      data-key={storeKey}
                      data-attr={editsAttr && `${editsAttr}:kinds`}
                      initialValue={noValueKinds}
                      format={themeEditorValueKindsFormat}
                    >
                      {({ value: valueKinds, setValue: setValueKinds }) => {
                        const theme = themeCssApplyEdits(themeCssParse(allThemes[themeName] ?? ''), edits, themeTemplateSelectors)
                        const rules = theme.nodes.filter((node): node is ThemeEditorRule => node.kind !== 'comment')

                        const context: Omit<ThemeEditorContextValue, 'tailwind'> = {
                          labels: themeEditorLabelsResolve(labels),
                          themeNames,
                          themeName,
                          setThemeName,
                          rules,
                          css: themeCssSerialize(theme),
                          edits,
                          setProperty: (selector, property, value) => {
                            if (value !== null && !themeCssIsValidDeclaration(property, value)) return false
                            setEdits((current) => ({ ...current, [selector]: { ...current[selector], [property]: value } }))
                            return true
                          },
                          resetRule: (selector) =>
                            setEdits((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== selector))),
                          removeRule: (selector) => setEdits((current) => ({ ...current, [selector]: null })),
                          addRule: (selector) => setEdits((current) => ({ ...current, [selector]: current[selector] ?? {} })),
                          listTailwindClasses,
                          tokens: themeGetTokens(theme),
                          valueKinds,
                          setValueKind: (selector, property, kind) =>
                            setValueKinds((current) => ({ ...current, [selector]: { ...current[selector], [property]: kind } })),
                          loadTheme,
                          loadError,
                          loadedThemeNames: Object.keys(loaded),
                          removeTheme: (name) => setLoaded((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== name))),
                        }

                        return (
                          <ThemeEditorProvider
                            value={context}
                            compileTailwind={compileTailwind}
                            theme={offeredTheme}
                            setTheme={setTheme}
                          >
                            {children}
                          </ThemeEditorProvider>
                        )
                      }}
                    </Persist.Root>
                  )}
                </Persist.Root>
              )
            }}
          </Persist.Root>
        )
      }}
    </Persist.Root>
  )
}

/**
 * Switches the theme being edited.
 */
function ThemeEditorThemeSelect() {
  const { themeNames, themeName, setThemeName, labels } = useThemeEditor()

  return (
    <CtrlSelectValue
      aria-label={labels.theme}
      value={themeName}
      values={themeNames}
      onValueChange={setThemeName}
    />
  )
}

/**
 * Applies the edited theme where it is rendered, so the preview is exactly the file that Output shows and Download saves.
 * Render it inside an `IsolatedFrame` from `@practic/bui/app` with the widgets to preview, so the theme styles only
 * them and not the editor or the page. Rules using `@apply` are followed by their compiled CSS, which comes later so it
 * takes precedence as in a built theme.
 */
function ThemeEditorStyle() {
  const { css, tailwind } = useThemeEditor()

  return (
    <>
      <style>{css}</style>
      {tailwind.css && <style>{tailwind.css}</style>}
    </>
  )
}

/** The preview stylesheet for a `ThemeEditor.AppFrame`: the preview holds nothing but the app, filling it. */
export const themeEditorAppFrameCss = 'body { margin: 0; } iframe { display: block; width: 100%; height: 100vh; border: 0; }'

/** Props for the element `ThemeEditor.AppFrame` renders, applied after its own (bui's `WidgetOverrides`). */
export type ThemeEditorAppFrameOverrides = WidgetOverrides<{ Frame: Omit<ComponentProps<'iframe'>, 'src' | 'title'> }>

/** Props of `ThemeEditor.AppFrame`. */
type ThemeEditorAppFrameProps = Required<Pick<ComponentProps<'iframe'>, 'src' | 'title'>> & {
  /** Props for the iframe; an `onLoad` given here runs after the frame's own. */
  overrides?: ThemeEditorAppFrameOverrides
}

/**
 * Your own running app as the preview, so the theme is edited on the real pages: pass it as `ThemeEditorPanel`'s
 * `preview`, with `themeEditorAppFrameCss` as `previewCss`. It opens a page of the app in a frame, which must be of the
 * editor's origin, and puts the edited theme at the end of each page's head as the frame loads it, after the theme the
 * app bundles, so every edit shows at once and follows the app from page to page.
 *
 * @param props - Frame props. `src`: The page of the app the frame opens on, of the editor's origin. `title`: Names the
 * frame for assistive technology.
 */
function ThemeEditorAppFrame({ src, title, overrides = {} }: ThemeEditorAppFrameProps) {
  const { onLoad: onFrameLoad, ...propsFrame } = overrides.propsFrame ?? {}
  const [appDocument, setAppDocument] = useState<Document | null>(null)

  return (
    <>
      <iframe
        {...widgetOverride<ComponentProps<'iframe'>>(
          {
            src,
            title,
            onLoad: (event) => {
              const loaded = event.currentTarget.contentDocument
              // Chromium's renderer crashes running a view transition in a frame nested in the preview's own frame, so
              // the app's pages change at once in the preview, as React does wherever the browser lacks view transitions
              if (loaded) Object.defineProperty(loaded, 'startViewTransition', { value: undefined, configurable: true })
              setAppDocument(loaded)
              onFrameLoad?.(event)
            },
          },
          propsFrame,
        )}
      />
      {appDocument && createPortal(<ThemeEditorStyle />, appDocument.head)}
    </>
  )
}

/**
 * Reports why the theme's `@apply` rules failed to compile, such as an unknown utility class; the preview keeps the
 * last successful result meanwhile.
 */
function ThemeEditorTailwindError() {
  const { error } = useThemeEditor().tailwind
  return error ? <p className='m-0 text-xs text-red-600 dark:text-red-400'>{error}</p> : null
}

/**
 * Renders its children only while the edited theme uses `@apply`, to warn that the file needs Tailwind to work.
 *
 * @param props - Notice content.
 * @param props.children - Content shown while the theme requires Tailwind.
 */
function ThemeEditorTailwindNotice({ children }: { children: ReactNode }) {
  return themeCssRequiresTailwind(useThemeEditor().css) ? children : null
}

/**
 * Reports why the last theme offered to the editor was refused, from code or a file, listing the first contract
 * problems found; the editor keeps the theme it had.
 */
function ThemeEditorLoadError() {
  const { loadError, labels } = useThemeEditor()
  if (!loadError) return null

  return (
    <div
      role='alert'
      className='m-0 text-xs text-red-600 dark:text-red-400'
    >
      <p className='m-0'>{labels.loadRefused(loadError.name)}</p>
      <ul className='m-0 ps-4'>
        {loadError.messages.slice(0, 3).map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Opens a `.css` theme file from disk as a new theme named after the file, as the `theme` prop does from code. A file
 * that does not follow the theme template is refused, and `ThemeEditor.LoadError` says why.
 */
function ThemeEditorLoad() {
  const { loadTheme, labels } = useThemeEditor()
  const inputRef = useRef<HTMLInputElement>(null)

  /**
   * Reads the chosen file and loads it.
   *
   * @param event - Change event of the hidden file input.
   */
  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    // Clear the selection so choosing the same file again still triggers a change
    input.value = ''
    if (!file) return
    loadTheme({ name: file.name.replace(/\.css$/i, ''), css: await file.text() })
  }

  return (
    <>
      <Button onClick={() => inputRef.current?.click()}>{labels.load}</Button>
      <input
        ref={inputRef}
        type='file'
        accept='text/css,.css'
        hidden
        onChange={(event) => void handleFileChange(event)}
      />
    </>
  )
}

/**
 * Removes the selected theme, after asking, when it was loaded from code or a file; built-in themes stay. Renders
 * nothing for a built-in theme.
 */
function ThemeEditorRemoveTheme() {
  const { themeName, loadedThemeNames, removeTheme, labels } = useThemeEditor()
  const [confirm, confirmDialog] = useConfirm()
  if (!loadedThemeNames.includes(themeName)) return null

  /**
   * Asks before removing the theme, since its edits go with it.
   */
  const remove = async () => {
    const confirmed = await confirm({
      title: labels.removeThemeTitle(themeName),
      description: labels.removeThemeDescription,
      confirmLabel: labels.remove,
      confirmVariant: 'danger',
      cancelLabel: labels.cancel,
    })
    if (confirmed) removeTheme(themeName)
  }

  return (
    <>
      {confirmDialog}
      <Button
        data-variant='danger'
        onClick={() => void remove()}
      >
        {labels.removeTheme}
      </Button>
    </>
  )
}

/**
 * Shows the edited theme file.
 */
function ThemeEditorOutput() {
  return <pre className='m-0 overflow-auto p-3 font-mono text-xs leading-relaxed'>{useThemeEditor().css}</pre>
}

/**
 * Copies the edited theme file to the clipboard and reports the outcome on the button.
 */
function ThemeEditorCopy() {
  const { css, labels } = useThemeEditor()
  return (
    <ButtonCopy
      text={css}
      labels={labels.copy}
    />
  )
}

/**
 * Saves the edited theme as `<theme>.css`.
 */
function ThemeEditorDownload() {
  const { css, themeName, labels } = useThemeEditor()

  return (
    <ButtonDownload
      fileName={`${themeName}.css`}
      text={css}
      mediaType='text/css'
    >
      {labels.download}
    </ButtonDownload>
  )
}

/**
 * Adds a rule for a new selector, such as `.Button:hover`, which must extend a part the theme knows or be a `:root`
 * token block. The rule is placed after its part's selectors.
 */
function ThemeEditorAddRule() {
  const { rules, addRule, labels } = useThemeEditor()
  const [selector, setSelector] = useState('')
  const [error, setError] = useState<string>()

  /**
   * Validates the selector against the theme before creating its rule.
   *
   * @param event - Submit event of the form.
   */
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const checked = themeCheckNewSelector(
      rules.map((rule) => rule.selector),
      selector,
    )
    if (!checked.ok) return setError(checked.reason === 'taken' ? labels.selectorTaken : labels.selectorUnknownPart)

    addRule(checked.value)
    setSelector('')
    setError(undefined)
  }

  return (
    <form
      className='flex flex-wrap items-center gap-2'
      onSubmit={submit}
    >
      <Input
        aria-label={labels.newSelector}
        className={`${codeFieldClass} flex-1`}
        placeholder='.Button:hover'
        value={selector}
        onValueChange={setSelector}
      />
      <Button
        type='submit'
        disabled={!selector.trim()}
      >
        {labels.addRule}
      </Button>
      {error && <p className='w-full text-xs text-red-600 dark:text-red-400'>{error}</p>}
    </form>
  )
}

/**
 * Renders its children once per selector of the edited theme, giving rule parts access to that selector.
 *
 * @param props - Rule layout and an optional filter.
 * @param props.filter - Keeps only the selectors it returns `true` for.
 * @param props.children - Layout repeated for every rule, built from the rule parts.
 */
function ThemeEditorRules({ filter, children }: { filter?: (selector: string) => boolean; children: ReactNode }) {
  const { rules, edits } = useThemeEditor()

  return rules
    .filter((rule) => !filter || filter(rule.selector))
    .map((rule) => {
      const items = rule.kind === 'rule' ? themeCssParseBody(rule.body).flatMap((item) => (item.kind === 'declaration' ? [item] : [])) : []

      return (
        <ThemeEditorRuleContext
          key={rule.selector}
          value={{
            rule,
            declarations: items.filter((item) => item.property !== '@apply').map(({ property, value }) => ({ property, value })),
            apply: items.find((item) => item.property === '@apply')?.value ?? '',
            variables: themeCssGetRuleVariables(rule),
            isTemplate: themeTemplateSelectors.has(rule.selector),
            edited: rule.selector in edits,
          }}
        >
          {children}
        </ThemeEditorRuleContext>
      )
    })
}

/**
 * Shows the rule's selector, marked with `data-active` when the rule is uncommented and `data-edited` when it differs
 * from the theme file.
 */
function ThemeEditorRuleLabel() {
  const { rule, edited } = useThemeEditorRule()

  return (
    <code
      className='font-mono text-xs wrap-anywhere'
      data-active={rule.kind === 'rule' || undefined}
      data-edited={edited || undefined}
    >
      {rule.selector}
    </code>
  )
}

/**
 * Lists the runtime variables Base UI sets on the rule's part, which values can read with `var()`.
 */
function ThemeEditorRuleVariables() {
  const { variables } = useThemeEditorRule()
  const { labels } = useThemeEditor()
  if (variables.length === 0) return null

  return (
    <p className='m-0 text-xs opacity-70'>
      {labels.baseUiSets}{' '}
      {variables.map((variable, index) => (
        <span key={variable}>
          {index > 0 && ', '}
          <code className='font-mono'>{variable}</code>
        </span>
      ))}
    </p>
  )
}

/**
 * Edits the rule's declarations in place: each value updates the theme as you type, and removing the last declaration
 * of a template rule comments it back into its scaffold.
 */
function ThemeEditorRuleProperties() {
  const { edits, setProperty, tokens, valueKinds, setValueKind, labels } = useThemeEditor()
  const { rule, declarations, variables } = useThemeEditorRule()

  return declarations.map(({ property, value }) => {
    // the text as typed, since the theme trims it and a trailing space may precede the next word
    const typed = edits[rule.selector]?.[property] ?? value

    return (
      <div
        key={property}
        className='flex items-center gap-2'
      >
        <code className='w-36 shrink-0 truncate font-mono text-xs'>{property}</code>
        <CssValuePanel
          property={property}
          value={typed}
          onValueChange={(next) => setProperty(rule.selector, property, next)}
          kind={valueKinds[rule.selector]?.[property]}
          onKindChange={(kind) => setValueKind(rule.selector, property, kind)}
          variables={[
            { label: labels.themeTokens, names: tokens },
            { label: labels.baseUiVariables, names: variables },
          ]}
        />
        <Input
          aria-label={labels.propertyValue(property)}
          className={`${codeFieldClass} flex-1`}
          value={typed}
          onValueChange={(next) => setProperty(rule.selector, property, next)}
        />
        <Button
          aria-label={labels.removeProperty(property)}
          onClick={() => setProperty(rule.selector, property, null)}
        >
          ×
        </Button>
      </div>
    )
  })
}

/**
 * Adds a declaration to the rule, activating a commented scaffold in place. Property names may be written as in CSS
 * (`background-color`) or as in React's `style={}` (`backgroundColor`).
 */
function ThemeEditorRuleAddProperty() {
  const { setProperty, tokens, setValueKind, labels } = useThemeEditor()
  const { rule, variables } = useThemeEditorRule()
  const [propertyName, setPropertyName] = useState('')
  const [value, setValue] = useState('')
  const [kind, setKind] = useState<CssValueKind>()
  // counts added properties, so the value dialog remounts (and closes) once its draft is used
  const [added, setAdded] = useState(0)

  /**
   * Adds the drafted declaration and clears the form. Names may be written as in CSS or as in React's `style={}`
   * (`backgroundColor`, `WebkitAppearance`), resolved through the property names `@webref/css` lists.
   *
   * @param event - Submit event of the form.
   */
  const addProperty = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = (await cssValueLoadTypes()).toCssPropertyName(propertyName.trim())
    if (!/^-{0,2}[a-zA-Z][\w-]*$/.test(name)) return

    // keep the draft when the value is refused, so it can be corrected
    if (!setProperty(rule.selector, name, value.trim())) return
    if (kind) setValueKind(rule.selector, name, kind)
    setPropertyName('')
    setValue('')
    setKind(undefined)
    setAdded((count) => count + 1)
  }

  return (
    <form
      className='flex items-center gap-2'
      onSubmit={(event) => void addProperty(event)}
    >
      <SuggestInput
        aria-label={labels.property}
        placeholder={labels.propertyPlaceholder}
        value={propertyName}
        suggestions={getCssPropertyNames()}
        onValueChange={setPropertyName}
        style={{ width: '9rem', flexShrink: 0, fontFamily: 'ui-monospace, monospace', fontSize: '0.75rem' }}
      />
      <CssValuePanel
        key={added}
        property={propertyName}
        value={value}
        onValueChange={(next) => {
          setValue(next)
          return true
        }}
        kind={kind}
        onKindChange={setKind}
        variables={[
          { label: labels.themeTokens, names: tokens },
          { label: labels.baseUiVariables, names: variables },
        ]}
      />
      <Input
        aria-label={labels.value}
        className={`${codeFieldClass} flex-1`}
        placeholder={labels.valuePlaceholder}
        value={value}
        onValueChange={setValue}
      />
      <Button
        type='submit'
        disabled={!propertyName.trim()}
      >
        {labels.add}
      </Button>
    </form>
  )
}

/**
 * Discards the rule's edits, restoring it as the theme file has it.
 */
function ThemeEditorRuleReset() {
  const { resetRule, labels } = useThemeEditor()
  const { rule, edited } = useThemeEditorRule()

  return (
    <Button
      disabled={!edited}
      onClick={() => resetRule(rule.selector)}
    >
      {labels.reset}
    </Button>
  )
}

/**
 * Comments an active template rule back into its scaffold, or deletes a rule the template does not define.
 */
function ThemeEditorRuleRemove() {
  const { removeRule, labels } = useThemeEditor()
  const { rule, isTemplate } = useThemeEditorRule()
  if (rule.kind === 'scaffold') return null

  return <Button onClick={() => removeRule(rule.selector)}>{isTemplate ? labels.commentOut : labels.deleteRule}</Button>
}

/**
 * Edits the Tailwind utilities the rule applies, written into the theme as `@apply`; clearing the field removes them.
 */
function ThemeEditorRuleApply() {
  const { edits, setProperty, listTailwindClasses } = useThemeEditor()
  const { rule, apply } = useThemeEditorRule()

  return (
    <TailwindClassField
      // the text as typed, so the space between two classes survives until the next one is written
      value={edits[rule.selector]?.['@apply'] ?? apply}
      onValueChange={(next) => setProperty(rule.selector, '@apply', next.trim() ? next : null)}
      listClasses={listTailwindClasses}
    />
  )
}

/**
 * Shows the rule's source text as it appears in the theme file.
 */
function ThemeEditorRuleSource() {
  return <pre className='m-0 overflow-x-auto font-mono text-xs opacity-70'>{useThemeEditorRule().rule.raw}</pre>
}

/**
 * Lays out one theme rule with every rule part, collapsed under its selector, as the editor panel does. Its editing
 * parts mount the first time it opens, since the theme has over a thousand rules, and then stay mounted while it is
 * collapsed, so value dialogs opened from it stay open. Render it inside `ThemeEditor.Rules`.
 */
function ThemeEditorRuleItem() {
  const [opened, setOpened] = useState(false)

  return (
    <Collapsible.Root
      onOpenChange={(open) => {
        if (open) setOpened(true)
      }}
    >
      <Collapsible.Trigger className='w-full text-start [&>code]:opacity-60 [&>code[data-active]]:font-semibold [&>code[data-active]]:opacity-100 [&>code[data-edited]]:text-amber-700 dark:[&>code[data-edited]]:text-amber-300'>
        <ThemeEditorRuleLabel />
      </Collapsible.Trigger>
      <Collapsible.Panel keepMounted>
        {opened && (
          <div className='grid gap-2 px-1 py-2'>
            <ThemeEditorRuleVariables />
            <ThemeEditorRuleProperties />
            <ThemeEditorRuleAddProperty />
            <ThemeEditorRuleApply />
            <div className='flex gap-2'>
              <ThemeEditorRuleReset />
              <ThemeEditorRuleRemove />
            </div>
            <ThemeEditorRuleSource />
          </div>
        )}
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}

/**
 * Edits a theme file built on `_template.css`, previewing it on the page and exporting the result.
 */
export const ThemeEditor = {
  Root: ThemeEditorRoot,
  ThemeSelect: ThemeEditorThemeSelect,
  Style: ThemeEditorStyle,
  AppFrame: ThemeEditorAppFrame,
  TailwindNotice: ThemeEditorTailwindNotice,
  TailwindError: ThemeEditorTailwindError,
  LoadError: ThemeEditorLoadError,
  Load: ThemeEditorLoad,
  RemoveTheme: ThemeEditorRemoveTheme,
  Output: ThemeEditorOutput,
  Copy: ThemeEditorCopy,
  Download: ThemeEditorDownload,
  AddRule: ThemeEditorAddRule,
  Rules: ThemeEditorRules,
  RuleLabel: ThemeEditorRuleLabel,
  RuleVariables: ThemeEditorRuleVariables,
  RuleProperties: ThemeEditorRuleProperties,
  RuleAddProperty: ThemeEditorRuleAddProperty,
  RuleApply: ThemeEditorRuleApply,
  RuleReset: ThemeEditorRuleReset,
  RuleRemove: ThemeEditorRuleRemove,
  RuleSource: ThemeEditorRuleSource,
  RuleItem: ThemeEditorRuleItem,
}

/** What `useThemeEditor` returns: the edited theme and the actions that change it. */
type ThemeEditorState = ThemeEditorContextValue

/** What `useThemeEditorRule` returns: one rule of the theme, as the rule parts see it. */
type ThemeEditorRuleState = ThemeEditorRuleContextValue

export type {
  CompileTailwind,
  ThemeEditorAppFrameProps,
  ThemeEditorLoadFailure,
  ThemeEditorRootProps,
  ThemeEditorRuleState,
  ThemeEditorState,
  ThemeEditorStateProps,
}
export type { TailwindListClasses, TailwindClasses } from '@practic/bui/widgets/css'

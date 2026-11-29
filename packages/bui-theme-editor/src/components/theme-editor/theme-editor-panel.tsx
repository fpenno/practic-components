import { IsolatedFrame } from '@practic/bui/app'
import { persistStorageKey } from '@practic/bui/persist'
import { Collapsible } from '@practic/bui'
import { showcaseIsWidgetSelector, showcaseList, showcasePageCss, ShowcasePage, type ShowcaseEntry } from '@practic/bui/showcase'
import { CtrlSelectValue } from '@practic/bui/widgets'
import { Persist } from '@practic/persist'
import { useRef, useState, type ReactNode } from 'react'
import { tailwindCompile, tailwindListClasses } from './tailwind'
import { themeEditorLabelsResolve, type ThemeEditorLabelsInput } from './labels-en'
import { ThemeEditor, type ThemeEditorLabels, type ThemeEditorRootProps } from './theme-editor'
import { themeEditorWidgetFormat } from './stored-formats'

// the selected theme, its edits, and the chosen widget, unless the caller keeps them elsewhere
const defaultStoreKey = persistStorageKey('bui-theme-editor', 'themes')

/** A component "Rules for" offers: the preview element it scrolls to (by `id`), its title, and its part-class prefixes. */
export type ThemeEditorWidgetEntry = Pick<ShowcaseEntry, 'id' | 'title' | 'parts'>

/** Every text the panel shows: the editor's, and the panel's own; English by default (`themeEditorLabelsEn`). */
export type ThemeEditorPanelLabels = ThemeEditorLabels & {
  /** The "Rules for" choice that shows every rule. */
  allWidgets: string
  rulesFor: string
  themeFile: string
  /** Shown while the theme uses `@apply`, which needs Tailwind to process. */
  tailwindNotice: ReactNode
  /** Accessible name of the preview frame. */
  preview: string
}

/** Everything the panel takes; all optional, so `<ThemeEditorPanel />` is the editor the demo page shows. */
export type ThemeEditorPanelProps = Partial<Omit<ThemeEditorRootProps, 'children' | 'labels'>> & {
  /** Texts to show instead of the English ones; any of the panel's and its parts'. */
  labels?: ThemeEditorLabelsInput<ThemeEditorPanelLabels>
  /** What the preview frame shows with the edited theme applied; every `@practic/bui` widget by default. */
  preview?: ReactNode
  /** Stylesheet the preview frame starts with, for the preview's own layout; the showcase page's by default. */
  previewCss?: string
  /** Components "Rules for" narrows the rules to, each scrolled to by its element `id`; the showcase's widgets by default. */
  widgets?: ThemeEditorWidgetEntry[]
}

/**
 * The whole theme editor without a page around it: widgets on the left, the rules on the right. The widgets sit in an
 * isolated frame that only the edited theme reaches, so they always show what the editor would save, while the editor
 * keeps the page's theme. Choosing a widget narrows the editor to its rules and scrolls the preview to it. It registers
 * nothing, so it fits inside an app's own page.
 *
 * @param props - Editor state, storage, themes and Tailwind loaders, all optional. `data-key`: Storage key of the
 * selection, edits and chosen widget; the demo's own by default. `data-attr`: Attribute under that key; `demo` by
 * default. `compileTailwind`: Compiles `@apply` rules for the preview; Tailwind's own, loaded lazily, by default.
 * `listTailwindClasses`: Lists Tailwind's classes for the class field; loaded lazily by default.
 */
export function ThemeEditorPanel({
  'data-key': storeKey = defaultStoreKey,
  'data-attr': storeAttr = 'demo',
  compileTailwind: compile = tailwindCompile,
  listTailwindClasses: listClasses = tailwindListClasses,
  preview = <ShowcasePage />,
  previewCss = showcasePageCss,
  widgets = showcaseList,
  labels: labelsGiven,
  ...rootProps
}: ThemeEditorPanelProps) {
  const labels = themeEditorLabelsResolve(labelsGiven)
  const rulesRef = useRef<HTMLDivElement>(null)
  const [previewDocument, setPreviewDocument] = useState<Document | null>(null)

  return (
    <ThemeEditor.Root
      {...rootProps}
      data-key={storeKey}
      data-attr={storeAttr}
      compileTailwind={compile}
      listTailwindClasses={listClasses}
      labels={labels}
    >
      <Persist.Root<string | null>
        data-key={storeKey}
        data-attr={`${storeAttr}:widget`}
        initialValue={null}
        format={themeEditorWidgetFormat}
      >
        {({ value: widgetId, setValue: setWidgetId }) => {
          const selectedWidget = widgets.find((widget) => widget.id === widgetId)

          /**
           * Narrows the editor to a widget's rules and brings the widget into view, or shows every rule again, starting
           * from the top of the list.
           *
           * @param id - Widget to focus, or `null` for all rules.
           */
          const selectWidget = (id: string | null) => {
            setWidgetId(id)
            rulesRef.current?.scrollTo({ top: 0 })
            if (id) previewDocument?.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }

          return (
            <main className='mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,30rem)] lg:items-start'>
              {/* never taller than the screen, on a phone too, where it sits above the preview: its rules scroll inside it
                  instead of stretching the page by thousands of rules */}
              <aside className='flex max-h-[calc(100vh-var(--app-header-height)-3rem)] flex-col gap-3 rounded-lg border p-3 lg:sticky lg:top-[calc(var(--app-header-height)+1.5rem)] lg:col-start-2 lg:row-start-1'>
                <div className='flex items-center gap-2'>
                  <ThemeEditor.ThemeSelect />
                  <ThemeEditor.RemoveTheme />
                  <span className='flex-1' />
                  <ThemeEditor.Load />
                  <ThemeEditor.Copy />
                  <ThemeEditor.Download />
                </div>

                <label className='flex items-center gap-2 text-sm'>
                  {labels.rulesFor}
                  <CtrlSelectValue
                    aria-label={labels.rulesFor}
                    value={selectedWidget?.title ?? labels.allWidgets}
                    values={[labels.allWidgets, ...widgets.map((widget) => widget.title)]}
                    onValueChange={(title) => selectWidget(widgets.find((widget) => widget.title === title)?.id ?? null)}
                    overrides={{ propsTrigger: { style: { flex: 1 } } }}
                  />
                </label>

                <ThemeEditor.LoadError />
                <ThemeEditor.AddRule />
                <ThemeEditor.TailwindError />

                {/* active rules are emphasised and edited ones highlighted */}
                <div
                  ref={rulesRef}
                  className='flex min-h-0 flex-1 flex-col gap-1 overflow-auto'
                >
                  <ThemeEditor.Rules filter={selectedWidget && ((selector) => showcaseIsWidgetSelector(selectedWidget, selector, widgets))}>
                    <ThemeEditor.RuleItem />
                  </ThemeEditor.Rules>
                </div>

                <Collapsible.Root>
                  <Collapsible.Trigger className='w-full text-start'>{labels.themeFile}</Collapsible.Trigger>
                  <Collapsible.Panel>
                    <ThemeEditor.TailwindNotice>
                      <p className='m-0 px-1 py-2 text-xs text-amber-700 dark:text-amber-300'>{labels.tailwindNotice}</p>
                    </ThemeEditor.TailwindNotice>
                    <div className='max-h-80 overflow-auto'>
                      <ThemeEditor.Output />
                    </div>
                  </Collapsible.Panel>
                </Collapsible.Root>
              </aside>

              {/* the edited theme reaches only this frame; the editor around it keeps the page's own theme */}
              <IsolatedFrame
                title={labels.preview}
                // the showcase page's stylesheet by default, so the theme shows exactly as the package demo shows it
                css={previewCss}
                className='h-[calc(100vh-var(--app-header-height)-3rem)] w-full rounded-lg border'
                onLoad={(event) => setPreviewDocument(event.currentTarget.contentDocument)}
              >
                <ThemeEditor.Style />
                {preview}
              </IsolatedFrame>
            </main>
          )
        }}
      </Persist.Root>
    </ThemeEditor.Root>
  )
}

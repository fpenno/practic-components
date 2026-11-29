import { AppDocsLink, AppHeader, appChromeStyle } from '@practic/bui/app'
import { persistStorageKey } from '@practic/bui/persist'
import { Collapsible } from '@practic/bui'
import { Persist } from '@practic/persist'
import {
  tsConfigGetAnchorId,
  tsConfigParseJson,
  tsConfigToJson,
  TsConfigBuilder,
  tsConfigSections,
  TsParams,
  type TsConfig,
  type TsConfigJson,
} from '../tsconfig-builder'

import '@/index.css'
import '@practic/bui/themes/barebones.css'

const INITIAL_TS_CONFIG: TsConfig = {
  compilerOptions: {
    strict: true,
    target: TsParams.ScriptTarget.ES2022,
  },
}

// stored as written in tsconfig.json, which TypeScript validates again when it is read back
type StoredTsConfig = {
  config: TsConfigJson
}

const INITIAL_STORED_TS_CONFIG: StoredTsConfig = { config: tsConfigToJson(INITIAL_TS_CONFIG) }

export function Demo() {
  return (
    <Persist.Root<StoredTsConfig>
      data-key={persistStorageKey('tsconfig-builder', 'demo')}
      data-attr='tsconfig'
      initialValue={INITIAL_STORED_TS_CONFIG}
    >
      {({ value, setValue }) => (
        <TsConfigBuilder.Root
          config={tsConfigParseJson(value.config).config}
          setConfig={(config) => setValue({ config: tsConfigToJson(config) })}
        >
          {/* options on the left, live tsconfig.json preview pinned on the right; minmax(0, 1fr) stops wide docs from stretching the page */}
          <AppHeader
            title='Practic TsConfig Builder'
            actions={<AppDocsLink />}
          >
            <main className='mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)] lg:items-start'>
              <aside className='overflow-auto rounded-lg border border-slate-200 dark:border-white/15 lg:sticky lg:top-[calc(var(--app-header-height)+1.5rem)] lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100vh-var(--app-header-height)-3rem)]'>
                <TsConfigBuilder.Output />
              </aside>

              <div className='grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8'>
                {tsConfigSections.map((section) => (
                  <section
                    key={section.label}
                    id={tsConfigGetAnchorId(section.path)}
                    className='grid scroll-mt-[calc(var(--app-header-height)+1.5rem)] grid-cols-[minmax(0,1fr)] gap-1.5'
                  >
                    <h2 className='mb-1.5 font-mono text-sm font-semibold text-slate-500 dark:text-slate-400'>{section.label}</h2>

                    {section.properties.map((property) => (
                      <TsConfigBuilder.Option
                        key={property.path}
                        path={property.path}
                      >
                        {/* a set option gets an accent edge; the one linked from the preview gets a ring */}
                        <TsConfigBuilder.OptionDisclosure
                          id={tsConfigGetAnchorId(property.path)}
                          className='scroll-mt-[calc(var(--app-header-height)+1.5rem)] rounded-lg border border-slate-200 dark:border-white/15 target:ring-2 target:ring-blue-600/40 data-set:border-l-[3px] data-set:border-l-blue-600'
                        >
                          <Collapsible.Trigger className='w-full text-start'>
                            <TsConfigBuilder.OptionLabel />
                          </Collapsible.Trigger>

                          <Collapsible.Panel>
                            {/* chosen value, with TypeScript's reason when it rejects an edit */}
                            <div className='grid gap-2 px-3.5 py-3'>
                              <div className='flex flex-wrap items-start gap-3 *:first:min-w-0 *:first:flex-[1_1_20rem]'>
                                <TsConfigBuilder.OptionControl />
                                <TsConfigBuilder.OptionReset />
                              </div>
                              <TsConfigBuilder.OptionError />
                            </div>

                            {/* documentation */}
                            <div className='border-t border-slate-200 dark:border-white/15 px-3.5 py-3 text-slate-500 dark:text-slate-400 wrap-anywhere *:first:mt-0 *:last:mb-0'>
                              <TsConfigBuilder.OptionDocs />
                            </div>
                          </Collapsible.Panel>
                        </TsConfigBuilder.OptionDisclosure>
                      </TsConfigBuilder.Option>
                    ))}
                  </section>
                ))}
              </div>
            </main>

            {/* below lg the preview scrolls away with the page, so this brings it back; on wide screens it stays pinned */}
            <a
              href='#top'
              className='fixed right-4 bottom-4 rounded-full px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 lg:hidden'
              style={appChromeStyle}
            >
              ↑ Top
            </a>
          </AppHeader>
        </TsConfigBuilder.Root>
      )}
    </Persist.Root>
  )
}

export default Demo

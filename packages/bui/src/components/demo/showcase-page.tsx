import { showcaseList } from './showcase-list'

import pageCss from '@/index.css?inline'

/**
 * The stylesheet of the package demo's page, compiled: Tailwind's reset, the page colours and font, and the utilities
 * `ShowcasePage` uses. A frame that previews a theme loads it with the theme, so widgets there stand on the same ground
 * as in the demo.
 */
export const showcasePageCss = pageCss

/**
 * Every widget of the showcase in a titled card, as the package demo shows them. Its utilities come from the demo's
 * stylesheet, {@link showcasePageCss} where that stylesheet is not already on the page, so any page rendering it shows
 * a theme exactly as the demo does.
 */
export function ShowcasePage() {
  return (
    <main className='mx-auto grid w-full max-w-3xl grid-cols-[minmax(0,1fr)] gap-4 px-4 py-6'>
      {showcaseList.map(({ id, title, element }) => (
        <section
          key={id}
          id={id}
          className='grid scroll-mt-[calc(var(--app-header-height,0px)+1.5rem)] gap-2'
        >
          <h2 className='font-mono text-sm font-semibold opacity-70'>{title}</h2>
          <div className='flex min-w-0 flex-wrap items-start gap-3 rounded-lg border p-4'>{element}</div>
        </section>
      ))}
    </main>
  )
}

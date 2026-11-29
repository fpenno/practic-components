import { persistDefaultKey } from '@practic/persist/core'
import type { ReactNode } from 'react'
import { Email } from './email'
import { ListEvents } from './list-events'
import { SavedZoom } from './saved-zoom'
import { StoredDocument } from './stored-document'
import { Visits } from './visits'

/**
 * One titled card of the demo, with a line saying what it shows.
 *
 * @param props - Section props.
 * @param props.id - Anchor id of the section.
 * @param props.title - Heading, naming the README example.
 * @param props.description - What to try, and what to look for.
 * @param props.children - The example.
 */
function DemoSection({ id, title, description, children }: { id: string; title: string; description: ReactNode; children: ReactNode }) {
  return (
    <section
      id={id}
      className='grid scroll-mt-[calc(var(--app-header-height,0px)+1.5rem)] gap-2'
    >
      <h2 className='m-0 font-mono text-sm font-semibold opacity-70'>{title}</h2>
      <p className='m-0 text-sm opacity-80'>{description}</p>
      <div className='grid min-w-0 justify-items-start gap-3 rounded-lg border p-4'>{children}</div>
    </section>
  )
}

/**
 * Runs every example from `@practic/persist`'s README, beside the documents they store, so each change can be watched
 * landing in storage and surviving a reload. It lives in this demo because persist's examples are built from these
 * components, and this package depends on persist: persist's own page links here.
 */
export function PersistDemo() {
  return (
    <main className='mx-auto grid w-full max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6'>
      <DemoSection
        id='quick-start'
        title='Quick start'
        description='Type an address, then reload the page: the value is still there.'
      >
        <Email />
      </DemoSection>

      <DemoSection
        id='typed-value'
        title='Typing the value'
        description={
          <>
            A record typed with <code>{'Persist.Root<EventsCalendar>'}</code>, since its empty initial value says nothing about its entries. Each
            event's time is a <code>Date</code>: watch it stored as a tagged value below, and come back a <code>Date</code> after a reload.
          </>
        }
      >
        <ListEvents />
      </DemoSection>

      <DemoSection
        id='effect'
        title='Persist.Effect'
        description='The slider stands in for a map. Move it, then reload: the map opens at the saved zoom. Each change is copied into the stored view.'
      >
        <SavedZoom />
      </DemoSection>

      <DemoSection
        id='persisted-state'
        title='persistCreateState'
        description={
          <>
            A list of dates declared once and set by a plain function, <code>recordVisit()</code>, which the button calls. The component reads it with{' '}
            <code>usePersistedState</code>. Record a few, then reload.
          </>
        }
      >
        <Visits />
      </DemoSection>

      <DemoSection
        id='stored'
        title='Stored under my-app'
        description='The document the examples above share: one key, one attribute each, in the format every persistence layer reads.'
      >
        <StoredDocument storageKey='my-app' />
      </DemoSection>

      <DemoSection
        id='persist-layer'
        title='The default key'
        description="Where the header's colour-mode toggle stores its choice, in the same document format: registering persistLayer moves it into persist's store unchanged."
      >
        <StoredDocument storageKey={persistDefaultKey} />
      </DemoSection>
    </main>
  )
}

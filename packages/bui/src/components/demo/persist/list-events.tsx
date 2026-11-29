import { Persist } from '@practic/persist'
import { Button } from '@practic/bui'

type CalendarItem = {
  title: string
  // stored as JSON and read back as a Date
  when: Date
  location?: string
}

// event ids to events; an empty record says nothing about its entries, so the type is given explicitly
type EventsCalendar = Record<string, CalendarItem>

/**
 * The README's typed example: a persisted record whose type cannot be inferred from its empty initial value.
 */
export function ListEvents() {
  return (
    <Persist.Root<EventsCalendar>
      data-key='my-app'
      data-attr='calendar'
      initialValue={{}}
    >
      {({ value, setValue }) => (
        <>
          <ul>
            {Object.entries(value).map(([id, event]) => (
              <li key={id}>
                {event.title}, {event.when.toLocaleString()}
                {event.location && ` at ${event.location}`}
              </li>
            ))}
          </ul>
          <Button
            onClick={() =>
              setValue((current) => ({
                ...current,
                [crypto.randomUUID()]: { title: 'Stand-up', when: new Date(), location: 'Room 4' },
              }))
            }
          >
            Add a stand-up
          </Button>
        </>
      )}
    </Persist.Root>
  )
}

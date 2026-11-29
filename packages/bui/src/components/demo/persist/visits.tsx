import { persistCreateState, usePersistedState } from '@practic/persist'
import { Button } from '@practic/bui'

// declared once, at module scope, so components and plain functions share the same stored value
const visits = persistCreateState<Date[]>({ key: 'my-app', attr: 'visits', initialValue: [] })

/**
 * Records a visit: a plain function, callable from anywhere, that always sees the current value.
 */
export function recordVisit() {
  visits.set((current) => [...current, new Date()])
}

/**
 * The README's `persistCreateState` example: a value set by a plain function and read by a hook.
 */
export function Visits() {
  const { value } = usePersistedState(visits)

  return (
    <>
      <p>
        {value.length} visits, the last {value.at(-1)?.toLocaleString() ?? 'never'}
      </p>
      <Button onClick={recordVisit}>Record a visit</Button>
    </>
  )
}

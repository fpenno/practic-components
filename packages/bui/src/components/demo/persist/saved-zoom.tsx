import { Persist, type PersistState } from '@practic/persist'
import { Slider } from '@practic/bui'
import { useState } from 'react'

type MapView = { zoom: number }

/**
 * A map that owns its zoom while in use, starting from the saved one; `Persist.Effect` copies each change into storage.
 *
 * @param props - Map props.
 * @param props.view - Persisted view the zoom starts from and is saved to.
 */
function ZoomableMap({ view }: { view: PersistState<MapView> }) {
  // read before the first render, so the map opens at the saved zoom
  const [zoom, setZoom] = useState(view.value.zoom)

  return (
    <Persist.Effect
      state={view}
      valKey='zoom'
      val={zoom}
    >
      <Slider.Root
        value={zoom}
        min={1}
        max={10}
        onValueChange={(next) => setZoom(next)}
      >
        <Slider.Control>
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb aria-label='Map zoom' />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <p>Saved zoom: {view.value.zoom}</p>
    </Persist.Effect>
  )
}

/**
 * The README's `Persist.Effect` example: remembers a map's zoom, so the next visit opens where the last one left off.
 */
export function SavedZoom() {
  return (
    <Persist.Root
      data-key='my-app'
      data-attr='view'
      initialValue={{ zoom: 1 }}
    >
      {(view) => <ZoomableMap view={view} />}
    </Persist.Root>
  )
}

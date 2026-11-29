import {
  forceGraphCreateLayoutWorker,
  forceGraphLayoutInWorker,
  ForceGraphCanvas,
  FORCE_GRAPH_INITIAL_VIEW,
  type ForceGraphCoords3DRes,
  type ForceGraphView,
} from '@practic/force-directed'
import { useEffect, useState } from 'react'

const nodes = [
  { id: 'ada', label: 'Ada' },
  { id: 'grace', label: 'Grace' },
  { id: 'alan', label: 'Alan' },
  { id: 'edsger', label: 'Edsger' },
]
const links = [
  { source: 'ada', target: 'grace' },
  { source: 'grace', target: 'alan' },
  { source: 'alan', target: 'ada' },
  { source: 'edsger', target: 'alan' },
]
// close enough to read the labels, which show once a node is drawn 24 pixels wide
const view: ForceGraphView = { ...FORCE_GRAPH_INITIAL_VIEW, position: [0, 0, 3] }

/**
 * The README's worker example: a graph laid out off the main thread and drawn by `ForceGraphCanvas`.
 */
export function LaidOutNetwork() {
  const [graph, setGraph] = useState<ForceGraphCoords3DRes | null>(null)

  useEffect(() => {
    const worker = forceGraphCreateLayoutWorker()
    const controller = new AbortController()
    forceGraphLayoutInWorker(worker, { nodes, links, forces: { linkDistance: 60 } }, { signal: controller.signal })
      .then(setGraph)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error(error)
      })

    return () => {
      controller.abort()
      worker.terminate()
    }
  }, [])

  return (
    <div style={{ height: '100vh' }}>
      {graph ? (
        <ForceGraphCanvas
          graph={graph}
          view={view}
          linkColor='#888888'
        />
      ) : (
        'Laying out…'
      )}
    </div>
  )
}

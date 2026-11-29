import { ForceGraph } from '@practic/force-directed'
import '@practic/bui/themes/barebones.css'
import { forceGraphLabelsEn } from './explorer'

/**
 * The README's `storageKey` example: two graph apps on one page, each storing its own graph, with the quick start's
 * texts.
 */
export function TeamGraphs() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', height: '100vh' }}>
      <ForceGraph
        storageKey='left'
        labels={forceGraphLabelsEn}
      />
      <ForceGraph
        storageKey='right'
        labels={forceGraphLabelsEn}
      />
    </div>
  )
}

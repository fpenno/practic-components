import { NODES_GRAPH_DEFAULT_SETTINGS, NODES_GRAPH_INITIAL_VIEW, NodesGraphEditor, type ForceGraphCoords3DRes } from '@practic/force-directed'
import { useState } from 'react'
import '@practic/bui/themes/barebones.css'
import { nodesGraphLabelsEn } from './nodes-graph'

/**
 * The README's editor example: `NodesGraphEditor` editing a graph held in the caller's state, with the 2D app's texts.
 */
export function DiagramEditor() {
  const [graph, setGraph] = useState<ForceGraphCoords3DRes>({ nodes: [], links: [] })
  const [settings, setSettings] = useState(NODES_GRAPH_DEFAULT_SETTINGS)
  const [view, setView] = useState(NODES_GRAPH_INITIAL_VIEW)

  return (
    <div style={{ position: 'relative', height: '100vh' }}>
      <NodesGraphEditor
        graph={graph}
        onGraphChange={setGraph}
        settings={settings}
        onSettingsChange={setSettings}
        view={view}
        onViewChange={setView}
        labels={nodesGraphLabelsEn.editor}
      />
      <p style={{ position: 'absolute', right: 8, bottom: 8 }}>{graph.nodes.length} nodes</p>
    </div>
  )
}

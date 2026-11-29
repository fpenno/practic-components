import { AppDocsLink, AppHeader, AppNavigation, useHashRoute } from '@practic/bui/app'
import { persistRegisterLayer } from '@practic/bui/persist'
import { persistLayer } from '@practic/persist'
import { ForceGraph, NodesGraph } from '../force-graph'
import { forceGraphLabelsEn } from './examples/explorer'
import { nodesGraphLabelsEn } from './examples/nodes-graph'
import { LayoutDemo } from './layout-demo'

import '@/index.css'

import '@practic/bui/themes/barebones.css'

// the graphs and their settings panels share @practic/persist's store, so they never compete for the same keys
persistRegisterLayer(persistLayer)

/** The force graph with its texts in English, as the README's quick start words them. */
export function ForceGraphEn() {
  return <ForceGraph labels={forceGraphLabelsEn} />
}

/** The nodes graph with its texts in English, as the README's 2D app words them. */
export function NodesGraphEn() {
  return <NodesGraph labels={nodesGraphLabelsEn} />
}

const DEMO_VIEWS = [
  { id: 'force-graph', label: 'Force Graph', Component: ForceGraphEn },
  { id: 'nodes-graph', label: 'Nodes Graph', Component: NodesGraphEn },
  { id: 'layout', label: 'Layout', Component: LayoutDemo },
] as const

/**
 * Show one graph at a time, chosen from the header's navigation and kept in the URL hash so each view can be
 * linked to.
 */
export function Demo() {
  const [route, navigate] = useHashRoute()
  const view = DEMO_VIEWS.find((item) => item.id === route) ?? DEMO_VIEWS[0]

  return (
    <AppHeader
      title='Practic Force Directed'
      actions={<AppDocsLink />}
      navigation={
        <AppNavigation
          label='Graphs'
          items={DEMO_VIEWS}
          activeId={view.id}
          onNavigate={navigate}
        />
      }
    >
      {/* The graph runs full-bleed behind the translucent header; its floating UI stays clear of it */}
      <div className='fixed inset-0 [--app-safe-top:var(--app-header-height)]'>
        <view.Component />
      </div>
    </AppHeader>
  )
}

export default Demo

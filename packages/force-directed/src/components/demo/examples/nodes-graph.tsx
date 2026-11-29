import { NODES_GRAPH_HELP, NodesGraph, type NodesGraphProps } from '@practic/force-directed'
import '@practic/bui/themes/barebones.css'

/**
 * Every text the nodes graph shows, in English: the graph has no defaults, so another language replaces them all.
 */
export const nodesGraphLabelsEn: NodesGraphProps['labels'] = {
  editor: {
    addNode: 'Add node',
    arrange: 'Arrange',
    selected: (count) => `${count} nodes selected`,
    deleteNodes: 'Delete nodes',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit all nodes',
    node: { label: 'Label', color: 'Color', edit: 'Edit', remove: 'Remove', deleteNode: 'Delete node' },
    link: {
      label: 'Label',
      color: 'Color',
      curve: 'Curve',
      animation: 'Animation',
      curves: { straight: 'Straight', quadratic: 'Quadratic', cubic: 'Cubic', step: 'Step' },
      animations: { none: 'None', flow: 'Flow', pulse: 'Pulse' },
      reverse: 'Reverse',
      removeLink: 'Remove link',
    },
  },
  file: {
    download: 'Download',
    load: 'Load file',
    invalidJson: 'The file is not valid JSON.',
    invalidFile: 'Expected an object with "nodes" and "links" arrays.',
  },
  presets: { 'berlin-u-bahn': 'Berlin U-Bahn', 'old-world-languages': 'Old World Language Families', 'vitruvian-man': 'Vitruvian Man' },
  settings: {
    menu: 'Nodes graph settings',
    graphSection: 'Graph',
    graph: 'Graph',
    summary: ({ nodes, links }) => `${nodes} nodes · ${links} links`,
    label: 'Label',
    deleteGraph: 'Delete graph',
    deleteTitle: (label) => `Delete the graph "${label}"?`,
    deleteDescription: ({ nodes, links }) => `Its ${nodes} nodes, ${links} links and view are removed.`,
    delete: 'Delete',
    cancel: 'Cancel',
    newNodesSection: 'New nodes',
    newNodesHint: 'Click a node to use its color.',
    newLinksSection: 'New links',
    followColorMode: 'Follow the color mode',
    newLinksHint: 'Click a link to use its curve, animation and color.',
    newGraphSection: 'New graph',
    unnamed: (position) => `Graph ${position}`,
    newGraph: 'New graph',
    newGraphNote: 'Starts an empty graph, kept separately from the others.',
    contentSection: 'Content',
  },
  help: { title: 'Nodes graph help', close: 'Close Nodes graph help', markdown: NODES_GRAPH_HELP },
}

/**
 * The README's 2D app: the nodes graph with its presets, filling its parent, with its texts in English.
 */
export function GraphNotebook() {
  return (
    <div style={{ height: '100vh' }}>
      <NodesGraph labels={nodesGraphLabelsEn} />
    </div>
  )
}

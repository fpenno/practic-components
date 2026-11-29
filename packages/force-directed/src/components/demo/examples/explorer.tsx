import { FORCE_GRAPH_HELP, ForceGraph, type ForceGraphProps } from '@practic/force-directed'
import '@practic/bui/themes/barebones.css'

/**
 * Every text the graph shows, in English: the graph has no defaults, so another language replaces them all.
 */
export const forceGraphLabelsEn: ForceGraphProps['labels'] = {
  search: { name: 'Search node labels', placeholder: 'Search labels', noMatch: 'No label matches.', noneLabelled: 'No node is labelled yet.' },
  node: {
    title: 'Node',
    coordinates: 'Coordinates',
    label: 'Label',
    noLabel: 'No label',
    editHint: 'Double-click the node to move it and edit its label.',
    emptyHint: 'Click a node to see its coordinates; double-click it to move it and label it.',
  },
  generate: {
    nodes: 'Nodes',
    linkDistance: 'Link distance',
    label: 'Label',
    unnamed: (count) => `${count} nodes`,
    generate: 'Generate',
    note: 'Each node count and link distance pair is stored separately; an existing pair is opened instead.',
  },
  camera: { type: 'Type', types: { perspective: 'Perspective', orthographic: 'Orthographic' }, fieldOfView: 'Field of view' },
  file: {
    download: 'Download',
    load: 'Load file',
    invalidJson: 'The file is not valid JSON.',
    invalidFile: 'Expected an object with "nodes" and "links" arrays.',
  },
  settings: {
    menu: 'Force graph settings',
    graphSection: 'Graph',
    cameraSection: 'Camera',
    generateSection: 'Generate',
    contentSection: 'Content',
    graph: 'Graph',
    summary: ({ count, distance }) => `${count} nodes · link distance ${distance}`,
    label: 'Label',
    geometry: 'Geometry',
    geometries: { box: 'Box', sphere: 'Sphere', tetrahedron: 'Tetrahedron' },
    deleteGraph: 'Delete graph',
    deleteTitle: (label) => `Delete the graph "${label}"?`,
    deleteDescription: ({ count, distance }) => `Its ${count} nodes (link distance ${distance}) and camera view are removed.`,
    delete: 'Delete',
    replaceTitle: (label) => `Replace the graph "${label}"?`,
    replaceDescription: ({ count, distance }) =>
      `The file has ${count} nodes and link distance ${distance}, the same as this stored graph, which it overwrites.`,
    replace: 'Replace',
    cancel: 'Cancel',
  },
  defaultGraph: 'Default',
  rendering: 'Rendering',
  help: { title: 'Force graph help', close: 'Close Force graph help', markdown: FORCE_GRAPH_HELP },
}

/**
 * The README's quick start: the whole 3D graph app, filling its parent, with its texts in English.
 */
export function Explorer() {
  return (
    <div style={{ height: '100vh' }}>
      <ForceGraph labels={forceGraphLabelsEn} />
    </div>
  )
}

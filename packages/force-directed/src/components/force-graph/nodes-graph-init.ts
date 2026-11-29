import { type ForceGraphCoords3DRes } from '@/layout/coords'
import berlinUBahn from './presets/berlin-u-bahn.json'
import oldWorldLanguages from './presets/old-world-languages.json'
import vitruvianMan from './presets/vitruvian-man.json'

/** Graphs the nodes graph opens with, chosen from its settings; each keeps its own edits and view. The caller's labels name each. */
export const NODES_GRAPH_PRESETS = [
  { value: 'berlin-u-bahn', graph: berlinUBahn },
  { value: 'old-world-languages', graph: oldWorldLanguages },
  { value: 'vitruvian-man', graph: vitruvianMan },
] as const satisfies readonly { value: string; graph: ForceGraphCoords3DRes }[]

export type NodesGraphPresetId = (typeof NODES_GRAPH_PRESETS)[number]['value']

export const NODES_GRAPH_DEFAULT_PRESET: NodesGraphPresetId = 'old-world-languages'

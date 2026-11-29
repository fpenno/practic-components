import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { FORCE_GRAPH_INITIAL_VIEW } from './force-graph-camera'
import { fileValidator, ForceGraphCameraSettings, ForceGraphGenerateForm, ForceGraphNodePanel } from './force-graph-panels'
import { nodesGraphValidate } from './nodes-graph-data'

describe('force graph panels', () => {
  test('each panel shows the texts it is given, and none of its own', () => {
    const html = renderToString(
      <>
        <ForceGraphGenerateForm
          generation={{ id: '100-45', count: 100, distance: 45, label: 'x', geometry: 'sphere' }}
          onGenerate={() => undefined}
          labels={{
            nodes: 'Nœuds',
            linkDistance: 'Distance des liens',
            label: 'Libellé',
            unnamed: (count) => `${count} nœuds`,
            generate: 'Générer',
            note: 'Note',
          }}
        />
        <ForceGraphCameraSettings
          view={FORCE_GRAPH_INITIAL_VIEW}
          onViewChange={() => undefined}
          labels={{ type: 'Type de caméra', types: { perspective: 'Perspective', orthographic: 'Orthographique' }, fieldOfView: 'Champ de vision' }}
        />
        <ForceGraphNodePanel
          node={undefined}
          editable={false}
          position={undefined}
          open={false}
          onOpenChange={() => undefined}
          labels={{
            title: 'Nœud',
            coordinates: 'Coordonnées',
            label: 'Libellé',
            noLabel: 'Sans libellé',
            editHint: 'Indice',
            emptyHint: 'Cliquez un nœud',
          }}
        />
      </>,
    )
    for (const text of ['Nœuds', 'Distance des liens', 'Libellé', '100 nœuds', 'Générer', 'Type de caméra', 'Champ de vision', 'Nœud']) {
      expect(html).toContain(text)
    }
    for (const text of ['Link distance', 'Generate', 'Field of view', '100 nodes', '>Node<']) expect(html).not.toContain(text)
  })

  test('a refused file reads in the caller’s words; an accepted one passes through', () => {
    const validate = fileValidator(nodesGraphValidate, 'Ce fichier n’est pas un graphe.')
    expect(validate({ nodes: 'no' })).toEqual({ ok: false, error: 'Ce fichier n’est pas un graphe.' })
    expect(validate({ nodes: [], links: [] })).toEqual({ ok: true, value: { nodes: [], links: [] } })
  })
})

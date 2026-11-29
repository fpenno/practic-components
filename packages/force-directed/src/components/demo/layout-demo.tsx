import { ProgressDeterminate } from '@/components/progress'
import { ForceGraphCanvas, type ForceGraphCanvasHandle } from '@/components/force-graph/force-graph-canvas'
import { ForceGraphNodePanel, ForceGraphNodeSearch } from '@/components/force-graph/force-graph-panels'
import { forceGraphLabelsEn } from './examples/explorer'
import { nodesGraphLabelsEn } from './examples/nodes-graph'
import type { ForceGraphFile } from '@/components/force-graph/force-graph-generations'
import { forceGraphValidateJson } from '@/components/force-graph/force-graph-json'
import { NODES_GRAPH_PRESETS } from '@/components/force-graph/nodes-graph-init'
import type { ForceGraphCoords3DRes } from '@/layout/coords'
import { FORCE_GRAPH_DEFAULT_LINK_DISTANCE } from '@/layout/layout'
import type { ForceGraphRandomSource } from '@/layout/random'
import { forceGraphCreateLayoutWorker } from '@/layout/worker'
import { forceGraphLayoutInWorker, type ForceGraphLayoutWorkerOptions } from '@/layout/worker-protocol'
import { Button } from '@practic/bui'
import { appChromeStyle } from '@practic/bui/app'
import { downloadJson } from '@practic/bui/lib'
import { JsonFileActions, SettingNumber, CtrlSelectOption, PanelSection, type CtrlSelectOptionItem } from '@practic/bui/widgets'
import { useEffect, useRef, useState } from 'react'

const SOURCES = [
  { value: 'fixed', label: 'Fixed (seeded)' },
  { value: 'random', label: 'Random' },
] as const satisfies readonly CtrlSelectOptionItem<ForceGraphRandomSource>[]

const DIMENSIONS = [
  { value: '3', label: '3D' },
  { value: '2', label: '2D' },
  { value: '1', label: '1D' },
] as const satisfies readonly CtrlSelectOptionItem<string>[]

type Dimensions = (typeof DIMENSIONS)[number]['value']

/**
 * Name a layout's dimensions as the select shows them, so the result's view toggle says what it draws.
 *
 * @param dimensions - The dimensions a result was laid out in.
 */
function dimensionsLabel(dimensions: Dimensions) {
  return DIMENSIONS.find(({ value }) => value === dimensions)?.label
}

const DIMENSION_COUNTS = { '3': 3, '2': 2, '1': 1 } as const satisfies Record<Dimensions, ForceGraphLayoutWorkerOptions['dimensions']>

// a loaded file joins the presets and the generated graph as something to lay out
type InputId = (typeof NODES_GRAPH_PRESETS)[number]['value'] | 'generated' | 'file'

type LayoutRun =
  | { status: 'idle' }
  | { status: 'running'; percent: number }
  // the link distance it was laid out with goes into the download, which ForceGraph needs to load it
  // and the dimensions it was laid out in name the view that shows it, whatever the select holds since
  | { status: 'done'; graph: ForceGraphCoords3DRes; distance: ForceGraphFile['distance']; dimensions: Dimensions; milliseconds: number }
  | { status: 'error'; message: string }

// enough of the result to see its shape without rendering thousands of nodes
const PREVIEW_ITEMS = 3

/**
 * Show the layout tools on their own: choose a graph (a preset, a generated one, or a JSON file), set the layout
 * options, lay it out in a worker, and download the result as JSON. The result can be drawn by `ForceGraphCanvas`,
 * the 3D view without storage or panels, with the node search and panel placed below it rather than over it, to show
 * the pieces combine however a page needs.
 */
export function LayoutDemo() {
  const [inputId, setInputId] = useState<InputId>('generated')
  const [file, setFile] = useState<ForceGraphCoords3DRes | null>(null)
  const [count, setCount] = useState(1000)
  const [source, setSource] = useState<ForceGraphRandomSource>('fixed')
  const [dimensions, setDimensions] = useState<Dimensions>('3')
  const [linkDistance, setLinkDistance] = useState(FORCE_GRAPH_DEFAULT_LINK_DISTANCE)
  const [charge, setCharge] = useState(-30)
  const [run, setRun] = useState<LayoutRun>({ status: 'idle' })
  const [showIn3D, setShowIn3D] = useState(false)
  const canvasRef = useRef<ForceGraphCanvasHandle>(null)
  // the node last clicked or picked in the 3D view, shown in the node panel
  const [shownNodeId, setShownNodeId] = useState<string | null>(null)
  const [isNodePanelOpen, setIsNodePanelOpen] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)

  // leaving the view stops a layout still running
  useEffect(() => () => controllerRef.current?.abort(), [])

  const inputs: CtrlSelectOptionItem<InputId>[] = [
    ...NODES_GRAPH_PRESETS.map(({ value }) => ({ value, label: `Preset: ${nodesGraphLabelsEn.presets[value]}` })),
    { value: 'generated', label: 'Generated' },
    ...(file ? [{ value: 'file' as const, label: `File (${file.nodes.length} nodes)` }] : []),
  ]

  /**
   * Read what the chosen input lays out: a preset's or the file's nodes and links, or a node count to generate.
   */
  const getInput = (): ForceGraphLayoutWorkerOptions => {
    if (inputId === 'generated') return { len: count }
    if (inputId === 'file') return file ?? {}
    return NODES_GRAPH_PRESETS.find((preset) => preset.value === inputId)?.graph ?? {}
  }

  /**
   * Lay out the chosen input in a fresh worker, replacing a layout still running, and keep the result as JSON.
   */
  const layOut = async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    const worker = forceGraphCreateLayoutWorker()
    const started = performance.now()
    setRun({ status: 'running', percent: 0 })

    try {
      const graph = await forceGraphLayoutInWorker(
        worker,
        { ...getInput(), source, dimensions: DIMENSION_COUNTS[dimensions], forces: { linkDistance, charge } },
        { onProgress: (percent) => setRun({ status: 'running', percent }), signal: controller.signal },
      )
      setRun({ status: 'done', graph, distance: linkDistance, dimensions, milliseconds: Math.round(performance.now() - started) })
    } catch (error) {
      setRun(controller.signal.aborted ? { status: 'idle' } : { status: 'error', message: error instanceof Error ? error.message : String(error) })
    } finally {
      worker.terminate()
    }
  }

  return (
    <div className='size-full overflow-auto p-4 pt-[calc(var(--app-safe-top,0px)+1rem)]'>
      <div
        className='mx-auto flex max-w-xl flex-col gap-4 rounded-md p-4 text-sm lg:max-w-6xl'
        style={appChromeStyle}
      >
        <p>
          The layout without the viewer: <code>forceGraphLayoutInWorker</code> lays out a graph in a worker and returns JSON, ready to store or to
          render with anything.
        </p>

        {/* the settings beside the result where there is room, stacked above it where there is not, in a column the
            result's long JSON lines cannot widen: they scroll in their own box */}
        <div className='grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:items-start'>
          <div className='flex flex-col gap-4'>
            <PanelSection title='Graph'>
              <CtrlSelectOption
                label='Input'
                value={inputId}
                options={inputs}
                onChange={setInputId}
              />
              {inputId === 'generated' && (
                <SettingNumber
                  label='Nodes'
                  value={count}
                  min={2}
                  max={100_000}
                  step={1000}
                  onChange={(next) => setCount(Math.round(next))}
                />
              )}
              <JsonFileActions
                onDownload={
                  run.status === 'done' ? () => downloadJson('force-graph-layout.json', { distance: run.distance, ...run.graph }) : undefined
                }
                validate={forceGraphValidateJson}
                labels={{ download: 'Download', load: 'Load file', invalidJson: 'The file is not valid JSON.' }}
                onLoad={(graph) => {
                  setFile(graph)
                  setInputId('file')
                }}
              />
            </PanelSection>

            <PanelSection title='Layout'>
              <CtrlSelectOption
                label='Source'
                value={source}
                options={SOURCES}
                onChange={setSource}
              />
              <CtrlSelectOption
                label='Dimensions'
                value={dimensions}
                options={DIMENSIONS}
                onChange={setDimensions}
              />
              <SettingNumber
                label='Link distance'
                value={linkDistance}
                min={1}
                max={1000}
                step={5}
                onChange={setLinkDistance}
              />
              <SettingNumber
                label='Charge'
                value={charge}
                min={-1000}
                max={1000}
                step={10}
                onChange={setCharge}
              />
              <div className='grid grid-cols-2 gap-2'>
                <Button onClick={() => void layOut()}>Lay out</Button>
                <Button
                  disabled={run.status !== 'running'}
                  onClick={() => controllerRef.current?.abort()}
                >
                  Cancel
                </Button>
              </div>
            </PanelSection>
          </div>

          <PanelSection title='Result'>
            {run.status === 'idle' && <p className='opacity-70'>Lay out a graph to see its JSON.</p>}
            {run.status === 'running' && (
              <ProgressDeterminate
                label='Laying out'
                value={run.percent}
              />
            )}
            {run.status === 'error' && <p role='alert'>{run.message}</p>}
            {run.status === 'done' && (
              <>
                <p data-layout-summary>
                  {run.graph.nodes.length} nodes · {run.graph.links.length} links · {run.milliseconds} ms
                </p>
                <Button onClick={() => setShowIn3D((current) => !current)}>
                  {showIn3D ? `Hide ${dimensionsLabel(run.dimensions)}` : `Show in ${dimensionsLabel(run.dimensions)}`}
                </Button>
                {showIn3D && (
                  <div
                    data-layout-canvas
                    className='h-96 overflow-hidden rounded'
                  >
                    <ForceGraphCanvas
                      ref={canvasRef}
                      graph={run.graph}
                      onNodeClick={setShownNodeId}
                      geometry='sphere'
                      // the page behind is light, where the default white links would vanish
                      linkColor='#888888'
                    />
                  </div>
                )}
                {showIn3D && (
                  <div className='flex items-start gap-2'>
                    <ForceGraphNodeSearch
                      nodes={run.graph.nodes}
                      shownNodeId={shownNodeId}
                      onPick={(nodeId) => canvasRef.current?.clickNode(nodeId)}
                      labels={forceGraphLabelsEn.search}
                    />
                    <ForceGraphNodePanel
                      node={run.graph.nodes.find((node) => node.id === shownNodeId)}
                      position={run.graph.nodes.find((node) => node.id === shownNodeId)}
                      editable={false}
                      open={isNodePanelOpen}
                      onOpenChange={setIsNodePanelOpen}
                      labels={forceGraphLabelsEn.node}
                    />
                  </div>
                )}
                <pre
                  data-layout-preview
                  className='max-h-80 overflow-auto rounded bg-black/5 p-2 text-xs dark:bg-white/5'
                >
                  {JSON.stringify({ nodes: run.graph.nodes.slice(0, PREVIEW_ITEMS), links: run.graph.links.slice(0, PREVIEW_ITEMS) }, null, 2)}
                </pre>
              </>
            )}
          </PanelSection>
        </div>
      </div>
    </div>
  )
}

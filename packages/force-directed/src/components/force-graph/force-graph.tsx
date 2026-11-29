import { ProgressDeterminate } from '@/components/progress'
import { SafeArea, useConfirm, type ConfirmOptions, type SafeAreaProps } from '@practic/bui/app'
import { persistStorageKey } from '@practic/bui/persist'
import { Button, Dialog, Input, type Popover } from '@practic/bui'
import { HelpDialog, MarkdownContent, CtrlSelectOption, PanelSection, PanelSettings } from '@practic/bui/widgets'
import { Persist, type PersistState } from '@practic/persist'
import { useEffect, useRef, useState } from 'react'
import { forceGraphLabelNode, forceGraphMoveNode, type ForceGraphCoords3DRes, type ForceGraphPosition } from '@/layout/coords'
import { forceGraphCreateLayoutWorker } from '@/layout/worker'
import { forceGraphLayoutInWorker } from '@/layout/worker-protocol'
import {
  FORCE_GRAPH_GEOMETRY_TYPES,
  forceGraphGenerationsFormat,
  forceGraphGetGenerationId,
  type ForceGraphFile,
  type ForceGraphGeneration,
  type ForceGraphGenerations,
} from './force-graph-generations'
import { FORCE_GRAPH_INITIAL_VIEW, type ForceGraphView } from './force-graph-camera'
import { ForceGraphCanvas, type ForceGraphCanvasHandle } from './force-graph-canvas'
import { useCornerClearance } from './corner-clearance'
import { forceGraphCoordsFormat, forceGraphViewFormat } from './stored-formats'
import {
  ForceGraphCameraSettings,
  ForceGraphFileActions,
  ForceGraphGenerateForm,
  ForceGraphNodePanel,
  ForceGraphNodeSearch,
  type ForceGraphCameraSettingsLabels,
  type ForceGraphFileActionsLabels,
  type ForceGraphGenerateFormLabels,
  type ForceGraphNodePanelLabels,
  type ForceGraphNodeSearchLabels,
} from './force-graph-panels'
import type { ForceGraphGeometryType } from './force-graph-instances'
import { LABEL_MAX_LENGTH } from './nodes-graph-data'

const FORCE_GRAPH_NODE_COUNT = 9_999
const FORCE_GRAPH_LINK_DISTANCE = 45
const EMPTY_FORCE_GRAPH_COORDS: ForceGraphCoords3DRes = { nodes: [], links: [] }

/**
 * Build one of the force graph's storage keys, inside the caller's own namespace when it gave one, so several force
 * graphs on a page keep apart.
 *
 * @param storageKey - Caller's namespace, or empty for the package's own keys.
 * @param subkey - What the key holds, such as `generations`.
 */
function getForceGraphStorageKey(storageKey: string, subkey: string) {
  return persistStorageKey('force-directed', storageKey ? `${storageKey}-${subkey}` : subkey)
}

/** The settings of a graph, as its texts word them. */
export type ForceGraphSize = Pick<ForceGraphGeneration, 'count' | 'distance'>

export type ForceGraphProps = {
  /**
   * Namespace of everything the graph stores, so several force graphs on a page keep apart: keys become
   * `practic_force-directed_<storageKey>-<subkey>`. Without one, the package's own keys are used.
   */
  storageKey?: string
  /**
   * Every text the graph shows, by the part that shows it. None has a default: the caller words them all, in any
   * language.
   */
  labels: {
    search: ForceGraphNodeSearchLabels
    node: ForceGraphNodePanelLabels
    generate: ForceGraphGenerateFormLabels
    camera: ForceGraphCameraSettingsLabels
    file: ForceGraphFileActionsLabels
    /** The settings menu and its questions. */
    settings: {
      /** Accessible name of the menu's button. */
      menu: string
      graphSection: string
      cameraSection: string
      generateSection: string
      contentSection: string
      /** The select that switches between graphs. */
      graph: string
      /** The shown graph's node count and link distance. */
      summary: (graph: ForceGraphSize) => string
      label: string
      geometry: string
      /** Name of each node geometry. */
      geometries: Record<ForceGraphGeometryType, string>
      deleteGraph: string
      deleteTitle: (label: string) => string
      deleteDescription: (graph: ForceGraphSize) => string
      delete: string
      replaceTitle: (label: string) => string
      replaceDescription: (graph: ForceGraphSize) => string
      replace: string
      /** Backs out of the delete and replace questions. */
      cancel: string
    }
    /** Label of the first graph, stored with it before any other is generated. */
    defaultGraph: string
    /** Names the progress shown while a graph is laid out. */
    rendering: string
    /**
     * The help dialog: its title, its close button's accessible name, and the gestures and shortcuts as Markdown, such
     * as the English `FORCE_GRAPH_HELP`.
     */
    help: { title: string; close: string; markdown: string }
  }
}

/**
 * The graph shown before any is generated, and after every other is deleted.
 *
 * @param label - Its label.
 */
const defaultGeneration = (label: string): ForceGraphGeneration => ({
  id: forceGraphGetGenerationId(FORCE_GRAPH_NODE_COUNT, FORCE_GRAPH_LINK_DISTANCE),
  count: FORCE_GRAPH_NODE_COUNT,
  distance: FORCE_GRAPH_LINK_DISTANCE,
  label,
  geometry: 'sphere',
})

/** Imported coordinates waiting for the graph they belong to be mounted. */
type ForceGraphImport = { id: string; coords: ForceGraphCoords3DRes }

/**
 * Load and render the persisted force graph, showing progress while its worker runs.
 * @param props - Force graph content properties.
 * @param props.generation - Generation settings of the graph being shown.
 * @param props.state - Persisted coordinate state shared with the graph geometry.
 * @param props.viewState - Persisted camera settings, position and orbit target.
 * @param props.importedCoords - Coordinates loaded from a file that replace the stored ones.
 * @param props.onImported - Called once the imported coordinates are stored.
 * @param props.pinKey - Storage key the node panel keeps its pin under.
 * @param props.startStyle - Keeps the node panel and search clear of the help and settings (`useCornerClearance`).
 * @param props.labels - Texts of the graph.
 */
function ForceGraphContent({
  generation,
  state,
  viewState,
  importedCoords,
  onImported,
  pinKey,
  startStyle,
  labels,
}: {
  generation: ForceGraphGeneration
  state: PersistState<ForceGraphCoords3DRes>
  viewState: PersistState<ForceGraphView>
  importedCoords: ForceGraphCoords3DRes | null
  onImported: () => void
  pinKey: string
  startStyle: SafeAreaProps['style']
  labels: ForceGraphProps['labels']
}) {
  const canvasRef = useRef<ForceGraphCanvasHandle>(null)
  // double-clicked, so it can be moved and labelled
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  // last clicked, shown read only in the node panel
  const [inspectedNodeId, setInspectedNodeId] = useState<string | null>(null)
  // where the selected node is being dragged, until the move is committed to the stored coordinates
  const [dragPosition, setDragPosition] = useState<ForceGraphPosition | null>(null)
  const [isNodePanelOpen, setIsNodePanelOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const { setValue, value } = state
  const { count, distance } = generation
  const view = viewState.value
  const hasCoordinates = value.nodes.length > 0

  // The imported graph's store only exists once it is mounted, so the import is applied here rather than where it was read
  useEffect(() => {
    if (!importedCoords) return

    setValue(importedCoords)
    onImported()
  }, [importedCoords, onImported, setValue])

  useEffect(() => {
    if (hasCoordinates || importedCoords) return

    const worker = forceGraphCreateLayoutWorker()
    const controller = new AbortController()
    // remove unnecessary attributes: the worker returns clean JSON, with link ends in the stored form
    forceGraphLayoutInWorker(
      worker,
      { len: count, forces: { linkDistance: distance }, linkEnds: 'coords' },
      { onProgress: setProgress, signal: controller.signal },
    )
      .then(setValue)
      .catch((error: unknown) => {
        // Unmounting aborts the layout, which rejects; any other rejection is a real failure
        if (!controller.signal.aborted) throw error
      })

    return () => {
      controller.abort()
      worker.terminate()
    }
  }, [count, distance, hasCoordinates, importedCoords, setValue])

  if (!hasCoordinates) {
    return (
      <div className='absolute inset-0 grid place-items-center'>
        <ProgressDeterminate
          label={labels.rendering}
          value={progress}
        />
      </div>
    )
  }

  const shownNodeId = selectedNodeId ?? inspectedNodeId
  const shownNode = shownNodeId === null ? undefined : value.nodes.find((node) => node.id === shownNodeId)

  return (
    <>
      <ForceGraphCanvas
        ref={canvasRef}
        graph={value}
        view={view}
        onViewChange={viewState.setValue}
        geometry={generation.geometry}
        // a click shows the node read only, and the canvas ends the editing of any other node
        onNodeClick={setInspectedNodeId}
        onSelectedNodeChange={(nodeId) => {
          setSelectedNodeId(nodeId)
          if (nodeId !== null) setIsNodePanelOpen(true)
        }}
        onNodeDrag={(_, position) => setDragPosition(position)}
        onNodeMove={(nodeId, position) => {
          setValue((current) => forceGraphMoveNode(current, nodeId, position))
          setDragPosition(null)
        }}
      />
      <SafeArea
        placement='top-left'
        style={startStyle}
      >
        <div className='flex min-w-0 items-start gap-2'>
          <ForceGraphNodePanel
            pinKey={pinKey}
            node={shownNode}
            editable={shownNodeId === selectedNodeId}
            position={(shownNodeId === selectedNodeId && dragPosition) || shownNode}
            open={isNodePanelOpen}
            onOpenChange={setIsNodePanelOpen}
            onLabelChange={(nodeId, label) => setValue((current) => forceGraphLabelNode(current, nodeId, label))}
            labels={labels.node}
          />
          <ForceGraphNodeSearch
            nodes={value.nodes}
            shownNodeId={shownNodeId}
            onPick={(nodeId) => canvasRef.current?.clickNode(nodeId)}
            labels={labels.search}
          />
        </div>
      </SafeArea>
    </>
  )
}

/**
 * Configure the shown force graph: switch between generated graphs, rename them, change their geometry and camera,
 * generate new ones, and download or load their content.
 * @param props - Settings properties.
 * @param props.generation - Graph being shown.
 * @param props.registry - Persisted list of generated graphs.
 * @param props.viewState - Persisted camera settings of the shown graph.
 * @param props.coords - Coordinates of the shown graph, empty while it is generating.
 * @param props.setCoords - Updates the stored coordinates of the shown graph.
 * @param props.onImport - Receives validated coordinates for the graph they were registered under.
 * @param props.pinKey - Storage key the panel keeps its pin under.
 * @param props.labels - Texts of the menu and its questions.
 */
function ForceGraphSettings({
  generation,
  registry,
  viewState,
  coords,
  setCoords,
  onImport,
  pinKey,
  labels,
}: {
  generation: ForceGraphGeneration
  registry: PersistState<ForceGraphGenerations>
  viewState: PersistState<ForceGraphView>
  coords: ForceGraphCoords3DRes
  setCoords: PersistState<ForceGraphCoords3DRes>['setValue']
  onImport: (graphImport: ForceGraphImport) => void
  pinKey: string
  labels: ForceGraphProps['labels']
}) {
  const [confirm, confirmDialog] = useConfirm()
  const { settings } = labels
  const menuRef = useRef<Popover.Root.Actions>(null)

  /**
   * Leave the menu for a question, as native menus do, so the dialog receives Escape; a pinned menu stays open and
   * passes Escape on to the dialog instead.
   *
   * @param options - Question shown in the dialog.
   */
  const confirmFromMenu = (options: ConfirmOptions) => {
    menuRef.current?.close()
    return confirm(options)
  }

  /**
   * Change fields of a graph's registry entry.
   * @param id - Id of the graph to change.
   * @param patch - Label or geometry to store.
   */
  const updateGeneration = (id: string, patch: Partial<Pick<ForceGraphGeneration, 'label' | 'geometry'>>) =>
    registry.setValue((current) => ({ ...current, generations: current.generations.map((item) => (item.id === id ? { ...item, ...patch } : item)) }))

  /**
   * Remove the shown graph from the list after confirmation, clearing its stored coordinates and camera view so the
   * same node count and link distance generate afresh, and show the next remaining graph.
   */
  const deleteGeneration = async () => {
    const confirmed = await confirmFromMenu({
      title: settings.deleteTitle(generation.label),
      description: settings.deleteDescription(generation),
      confirmLabel: settings.delete,
      confirmVariant: 'danger',
      cancelLabel: settings.cancel,
    })
    if (!confirmed) return

    setCoords(EMPTY_FORCE_GRAPH_COORDS)
    viewState.setValue(FORCE_GRAPH_INITIAL_VIEW)
    registry.setValue((current) => {
      const generations = current.generations.filter((item) => item.id !== generation.id)
      const next = generations[0] ?? defaultGeneration(labels.defaultGraph)
      return { ...current, activeId: next.id, generations: generations.length > 0 ? generations : [next] }
    })
  }

  /**
   * Show the graph for a node count and link distance, registering it first when it was never generated.
   * @param entry - Generation settings; a label renames an existing graph.
   */
  const openGeneration = ({ count, distance, label, geometry }: Pick<ForceGraphGeneration, 'count' | 'distance' | 'label' | 'geometry'>) => {
    const id = forceGraphGetGenerationId(count, distance)
    registry.setValue((current) =>
      current.generations.some((item) => item.id === id)
        ? { ...current, activeId: id, generations: current.generations.map((item) => (item.id === id && label ? { ...item, label } : item)) }
        : {
            ...current,
            activeId: id,
            generations: [...current.generations, { id, count, distance, label: label || labels.generate.unnamed(count), geometry }],
          },
    )
    return id
  }

  /**
   * Register a validated file as a graph and hand its coordinates over to be stored, confirming before replacing one.
   * @param file - Validated file content.
   */
  const handleLoad = async ({ label, distance, geometry, nodes, links }: ForceGraphFile) => {
    const count = nodes.length
    const existing = registry.value.generations.find((item) => item.id === forceGraphGetGenerationId(count, distance))
    const confirmed =
      !existing ||
      (await confirmFromMenu({
        title: settings.replaceTitle(existing.label),
        description: settings.replaceDescription({ count, distance }),
        confirmLabel: settings.replace,
        // the generation it replaces is lost
        confirmVariant: 'danger',
        cancelLabel: settings.cancel,
      }))
    if (!confirmed) return

    const id = openGeneration({ count, distance, label, geometry })
    updateGeneration(id, { geometry })
    onImport({ id, coords: { nodes, links } })
  }

  return (
    <>
      {/* beside the menu, so the question stays mounted when an unpinned menu closes for it */}
      {confirmDialog}
      <PanelSettings
        label={settings.menu}
        actionsRef={menuRef}
        // kept with the graph list, so the menu stays open across graphs and reloads
        pinKeys={{ 'data-key': pinKey, 'data-attr': 'settings-pinned' }}
      >
        <PanelSection title={settings.graphSection}>
          <CtrlSelectOption
            label={settings.graph}
            value={generation.id}
            options={registry.value.generations.map((item) => ({ value: item.id, label: item.label }))}
            onChange={(activeId) => registry.setValue((current) => ({ ...current, activeId }))}
          />
          <p className='text-xs opacity-70'>{settings.summary(generation)}</p>
          <label className='flex flex-col gap-1'>
            {settings.label}
            <Input
              value={generation.label}
              maxLength={LABEL_MAX_LENGTH}
              onValueChange={(label) => updateGeneration(generation.id, { label: label.slice(0, LABEL_MAX_LENGTH) })}
            />
          </label>
          <CtrlSelectOption
            label={settings.geometry}
            value={generation.geometry}
            options={FORCE_GRAPH_GEOMETRY_TYPES.map((value) => ({ value, label: settings.geometries[value] }))}
            onChange={(geometry) => updateGeneration(generation.id, { geometry })}
          />
          <Button
            // The last graph stays, so there is always one to show
            disabled={registry.value.generations.length < 2}
            onClick={() => void deleteGeneration()}
          >
            {settings.deleteGraph}
          </Button>
        </PanelSection>

        <PanelSection title={settings.cameraSection}>
          <ForceGraphCameraSettings
            view={viewState.value}
            onViewChange={viewState.setValue}
            labels={labels.camera}
          />
        </PanelSection>

        <PanelSection title={settings.generateSection}>
          <ForceGraphGenerateForm
            generation={generation}
            onGenerate={({ count, distance, label }) => openGeneration({ count, distance, label, geometry: generation.geometry })}
            labels={labels.generate}
          />
        </PanelSection>

        <PanelSection title={settings.contentSection}>
          <ForceGraphFileActions
            fileName={`force-graph-${generation.id}.json`}
            file={
              coords.nodes.length > 0
                ? { label: generation.label, distance: generation.distance, geometry: generation.geometry, ...coords }
                : undefined
            }
            onLoad={(file) => void handleLoad(file)}
            labels={labels.file}
          />
        </PanelSection>
      </PanelSettings>
    </>
  )
}

/**
 * Show the active generated graph, keeping its coordinates and camera view under keys composed from its node count
 * and link distance, so every generated graph stays available.
 * @param props - Active graph properties.
 * @param props.registry - Persisted list of generated graphs.
 * @param props.storageKey - Caller's storage namespace, or empty for the package's own keys.
 * @param props.labels - Texts of the graph.
 */
function ForceGraphActive({
  registry,
  storageKey,
  labels,
}: {
  registry: PersistState<ForceGraphGenerations>
  storageKey: string
  labels: ForceGraphProps['labels']
}) {
  // the list of generated graphs, the active one, and the settings and node panels' pins
  const generationsKey = getForceGraphStorageKey(storageKey, 'generations')
  const [pendingImport, setPendingImport] = useState<ForceGraphImport | null>(null)
  const [importCount, setImportCount] = useState(0)
  const { endRef, startStyle } = useCornerClearance()
  const { activeId, generations } = registry.value
  const generation = generations.find((item) => item.id === activeId) ?? generations[0] ?? defaultGeneration(labels.defaultGraph)

  return (
    <Persist.Root<ForceGraphCoords3DRes>
      // A different graph has its own progress and selection, so it gets fresh component state
      key={generation.id}
      data-key={getForceGraphStorageKey(storageKey, `graph-${generation.id}`)}
      data-attr='default'
      initialValue={EMPTY_FORCE_GRAPH_COORDS}
      format={forceGraphCoordsFormat}
      storage='large-data'
    >
      {(state) => (
        <Persist.Root<ForceGraphView>
          data-key={getForceGraphStorageKey(storageKey, `view-${generation.id}`)}
          data-attr='default'
          initialValue={FORCE_GRAPH_INITIAL_VIEW}
          format={forceGraphViewFormat}
        >
          {(viewState) => (
            <div className='relative size-full'>
              <ForceGraphContent
                // An import may replace the shown graph, so its selection and progress start over
                key={importCount}
                generation={generation}
                state={state}
                viewState={viewState}
                importedCoords={pendingImport?.id === generation.id ? pendingImport.coords : null}
                onImported={() => setPendingImport(null)}
                pinKey={generationsKey}
                startStyle={startStyle}
                labels={labels}
              />
              <SafeArea placement='top-right'>
                <div
                  ref={endRef}
                  className='flex items-start gap-2'
                >
                  <Dialog.Root>
                    <HelpDialog.TriggerChrome aria-label={labels.help.title} />
                    <HelpDialog.Popup
                      title={labels.help.title}
                      closeLabel={labels.help.close}
                    >
                      <MarkdownContent>{labels.help.markdown}</MarkdownContent>
                    </HelpDialog.Popup>
                  </Dialog.Root>
                  <ForceGraphSettings
                    generation={generation}
                    registry={registry}
                    viewState={viewState}
                    coords={state.value}
                    setCoords={state.setValue}
                    onImport={(graphImport) => {
                      setPendingImport(graphImport)
                      setImportCount((current) => current + 1)
                    }}
                    pinKey={generationsKey}
                    labels={labels}
                  />
                </div>
              </SafeArea>
            </div>
          )}
        </Persist.Root>
      )}
    </Persist.Root>
  )
}

/**
 * Render a persisted 3D force-directed graph with a settings menu for generating, switching and configuring graphs.
 * @param props - Force graph properties.
 */
export function ForceGraph({ storageKey = '', labels }: ForceGraphProps) {
  const initial = defaultGeneration(labels.defaultGraph)
  return (
    <Persist.Root<ForceGraphGenerations>
      data-key={getForceGraphStorageKey(storageKey, 'generations')}
      data-attr='default'
      initialValue={{ activeId: initial.id, generations: [initial] }}
      format={forceGraphGenerationsFormat}
    >
      {(registry) => (
        <ForceGraphActive
          registry={registry}
          storageKey={storageKey}
          labels={labels}
        />
      )}
    </Persist.Root>
  )
}

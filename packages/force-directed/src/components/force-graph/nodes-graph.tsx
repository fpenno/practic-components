import { Button, Dialog, Input, type Popover } from '@practic/bui'
import { appChromeStyle, SafeArea, useConfirm, useTheme, type ConfirmOptions, type SafeAreaProps } from '@practic/bui/app'
import { downloadJson } from '@practic/bui/lib'
import { persistStorageKey } from '@practic/bui/persist'
import { SettingColor, HelpDialog, MarkdownContent, JsonFileActions, CtrlSelectOption, PanelSection, PanelSettings } from '@practic/bui/widgets'
import { Persist, type PersistState } from '@practic/persist'
import { Canvas } from '@react-three/fiber'
import { useEffect, useEffectEvent, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import * as THREE from 'three'
import { v4 as uuidv4 } from 'uuid'
import { linkGetNodeId, forceGraphMoveNode, type ForceGraphCoords3DRes } from '@/layout/coords'
import {
  linkCreate,
  nodeCreate,
  NODE_DEFAULT_COLOR,
  NODES_GRAPH_DEFAULT_SETTINGS,
  linkFindIndex,
  linkGetAnimation,
  linkGetColor,
  linkGetCurve,
  linkGetEnds,
  linkGetLabel,
  nodeGetColor,
  nodeGetLabel,
  GRAPH_BACKGROUND_COLORS,
  LABEL_MAX_LENGTH,
  LINK_ANIMATIONS,
  LINK_CURVES,
  LINK_THEME_COLORS,
  nodePatch,
  nodesGraphArrange,
  linkRemove,
  nodesMove,
  nodeRemove,
  nodesRemove,
  linkReverse,
  linkUpdate,
  nodesGraphValidate,
  type LinkAnimation,
  type LinkCurve,
  type LinkEnds,
  type LinkPatch,
  type NodePatch,
  type NodesGraphEntry,
  type NodesGraphRegistry,
  type NodesGraphSettings,
} from './nodes-graph-data'
import { fileValidator, type ForceGraphFileActionsLabels } from './force-graph-panels'
import { NODES_GRAPH_DEFAULT_PRESET, NODES_GRAPH_PRESETS, type NodesGraphPresetId } from './nodes-graph-init'
import { NodesGraphBackground } from './nodes-graph-background'
import { NODE_DEFAULT_SIZE, NodeBase, NodesGraphScene, type NodeSize } from './nodes-graph-scene'
import { nodesGraphCreateTools } from './nodes-graph-tools'
import nodesGraphHelp from './help/nodes-graph.md?raw'
import { NODES_GRAPH_INITIAL_VIEW, NodesGraphViewControls, type NodesGraphView, type NodesGraphViewHandle } from './nodes-graph-view'
import { useCornerClearance } from './corner-clearance'
import { forceGraphCoordsFormat, nodesGraphRegistryFormat, nodesGraphSettingsFormat, nodesGraphViewFormat } from './stored-formats'

// the graph, its settings, its view, and the settings panel's pin, each an attribute of this key
/** Every gesture and shortcut of the nodes graph, as Markdown, for a help dialog of the caller's own. */
export const NODES_GRAPH_HELP: string = nodesGraphHelp

const NODES_GRAPH_KEY = persistStorageKey('force-directed', 'nodes-graph')

const EMPTY_NODES_GRAPH: ForceGraphCoords3DRes = { nodes: [], links: [] }

/** Texts of {@link NodeEditor}. */
export type NodeEditorLabels = {
  label: string
  color: string
  /** Selects one of the node's links. */
  edit: string
  /** Removes one of the node's links. */
  remove: string
  deleteNode: string
}

/** Texts of {@link LinkEditor}; the names of curves and animations also name them in the settings. */
export type LinkEditorLabels = {
  label: string
  color: string
  curve: string
  animation: string
  curves: Record<LinkCurve, string>
  animations: Record<LinkAnimation, string>
  reverse: string
  removeLink: string
}

/** Texts of {@link NodesGraphEditor}. */
export type NodesGraphEditorLabels = {
  addNode: string
  arrange: string
  /** Shown while several nodes are selected. */
  selected: (count: number) => string
  deleteNodes: string
  zoomIn: string
  zoomOut: string
  fit: string
  node: NodeEditorLabels
  link: LinkEditorLabels
}

/** How many nodes and links a graph has, as its texts word them. */
export type NodesGraphSize = { nodes: number; links: number }

export type NodesGraphProps = {
  /**
   * Every text the graph shows, by the part that shows it. None has a default: the caller words them all, in any
   * language.
   */
  labels: {
    editor: NodesGraphEditorLabels
    file: ForceGraphFileActionsLabels
    /** Names of the preset graphs, stored with them on a first visit. */
    presets: Record<NodesGraphPresetId, string>
    /** The settings menu and its question. */
    settings: {
      /** Accessible name of the menu's button. */
      menu: string
      graphSection: string
      /** The select that switches between graphs. */
      graph: string
      summary: (graph: NodesGraphSize) => string
      label: string
      deleteGraph: string
      deleteTitle: (label: string) => string
      deleteDescription: (graph: NodesGraphSize) => string
      delete: string
      /** Backs out of the delete question. */
      cancel: string
      newNodesSection: string
      newNodesHint: string
      newLinksSection: string
      /** Lets new links follow the color mode again. */
      followColorMode: string
      newLinksHint: string
      newGraphSection: string
      /** The label a new graph gets when none is typed, shown as the field's placeholder. */
      unnamed: (position: number) => string
      newGraph: string
      newGraphNote: string
      contentSection: string
    }
    /**
     * The help dialog: its title, its close button's accessible name, and the gestures and shortcuts as Markdown, such
     * as the English `NODES_GRAPH_HELP`.
     */
    help: { title: string; close: string; markdown: string }
  }
}

/**
 * The graphs a first visit starts with: the presets, under the caller's names.
 *
 * @param presets - Names of the presets.
 */
const initialRegistry = (presets: NodesGraphProps['labels']['presets']): NodesGraphRegistry => ({
  activeId: NODES_GRAPH_DEFAULT_PRESET,
  graphs: NODES_GRAPH_PRESETS.map(({ value }) => ({ id: value, label: presets[value] })),
})

/**
 * Turn a graph label into a file name, such as `old-world-languages-tree`, keeping letters and digits of any script.
 *
 * @param label - Graph label.
 * @returns The name without extension, or `nodes-graph` when the label has no letters or digits.
 */
function toFileName(label: string) {
  return (
    label
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'nodes-graph'
  )
}

/**
 * Return the content a graph starts with before it is stored: its preset's, or nothing for one the user created.
 *
 * @param id - Id of the graph.
 */
function getInitialGraph(id: string): ForceGraphCoords3DRes {
  return NODES_GRAPH_PRESETS.find((preset) => preset.value === id)?.graph ?? EMPTY_NODES_GRAPH
}

// Nodes are selected as a set, from a click or a selection box; links by their ends rather than their index, which
// shifts when an earlier link is removed
type Selection = { kind: 'nodes'; ids: string[] } | ({ kind: 'link' } & LinkEnds) | null

/** Replaces the nodes graph's data, or updates it from the current data. */
export type NodesGraphSetGraph = Dispatch<SetStateAction<ForceGraphCoords3DRes>>

/**
 * Check whether a link connects two nodes, in either direction.
 *
 * @param link - Link to test.
 * @param firstId - Id of one node.
 * @param secondId - Id of the other node.
 */
function linksNodes({ source, target }: ForceGraphCoords3DRes['links'][number], firstId: string, secondId: string) {
  const sourceId = linkGetNodeId(source)
  const targetId = linkGetNodeId(target)
  return (sourceId === firstId && targetId === secondId) || (sourceId === secondId && targetId === firstId)
}

/**
 * Edit a 2D node graph with its editing panel, storing nothing itself: the caller holds the graph, the defaults for new
 * nodes and links, and the view, such as in `useState`, and receives every change. Agents get WebMCP tools over the
 * same graph while it is mounted. It fills its parent.
 *
 * @param props - Graph editor properties.
 * @param props.graph - Nodes and links being edited.
 * @param props.onGraphChange - Applies a change to the graph, given as the new graph or as an update of the current one.
 * @param props.settings - Defaults for new nodes and links.
 * @param props.onSettingsChange - Applies a change to the defaults, which clicking a node or link copies its look to.
 * @param props.view - Pan and zoom the editor opens at.
 * @param props.onViewChange - Receives the view after each pan, zoom or fit.
 * @param props.toolsStyle - Merged over the style of the safe area holding the editing panel in the top-left corner,
 * such as a `right` that keeps it clear of controls the caller places in the top-right one.
 * @param props.labels - Texts of the editor and its node and link editors.
 */
export function NodesGraphEditor({
  graph,
  onGraphChange,
  settings,
  onSettingsChange,
  view,
  onViewChange,
  toolsStyle,
  labels,
}: {
  graph: ForceGraphCoords3DRes
  onGraphChange: Dispatch<SetStateAction<ForceGraphCoords3DRes>>
  settings: NodesGraphSettings
  onSettingsChange: Dispatch<SetStateAction<NodesGraphSettings>>
  view: NodesGraphView
  onViewChange: (view: NodesGraphView) => void
  toolsStyle?: SafeAreaProps['style']
  labels: NodesGraphEditorLabels
}) {
  const [selection, setSelection] = useState<Selection>(null)
  const [nodeSizes, setNodeSizes] = useState<Record<string, NodeSize>>({})
  const { theme } = useTheme()
  const linkColor = LINK_THEME_COLORS[theme]
  const viewRef = useRef<NodesGraphViewHandle>(null)
  const selectedIds = selection?.kind === 'nodes' ? selection.ids : []
  // The node editor shows for a single selected node; several share a count and a delete button
  const selectedNode = selectedIds.length === 1 ? graph.nodes.find((node) => node.id === selectedIds[0]) : undefined
  const selectedLinkIndex = selection?.kind === 'link' ? linkFindIndex(graph, selection) : -1

  /**
   * Select the link at one index of the current graph, and copy its look to new links, so the next connection matches
   * it.
   *
   * @param index - Index of the link to select.
   */
  const selectLink = (index: number) => {
    const link = graph.links[index]
    if (!link) return
    setSelection({ kind: 'link', ...linkGetEnds(link) })
    const color = linkGetColor(link, '')
    onSettingsChange((current) => ({
      ...current,
      defaultCurve: linkGetCurve(link),
      defaultAnimation: linkGetAnimation(link),
      // a link without its own color follows the color mode, and so will the next one
      defaultLinkColor: color || undefined,
    }))
  }

  /**
   * Add a node at the given world coordinates and select it.
   *
   * @param x - Horizontal world coordinate.
   * @param y - Vertical world coordinate.
   */
  const addNode = (x: number, y: number) => {
    const node = nodeCreate({ x, y, color: settings.defaultNodeColor })
    onGraphChange((current) => ({ ...current, nodes: [...current.nodes, node] }))
    setSelection({ kind: 'nodes', ids: [node.id] })
  }

  // Tools read the latest render through these, so registering them once keeps them current
  const getGraph = useEffectEvent(() => graph)
  const getSettings = useEffectEvent(() => settings)
  const getLinkThemeColor = useEffectEvent(() => linkColor)

  useEffect(() => {
    const { modelContext } = document
    if (!modelContext) return

    const controller = new AbortController()
    const tools = nodesGraphCreateTools({
      getGraph: () => getGraph(),
      setGraph: onGraphChange,
      getSettings: () => getSettings(),
      getLinkThemeColor: () => getLinkThemeColor(),
    })
    for (const tool of tools) {
      modelContext.registerTool(tool, { signal: controller.signal }).catch((error: unknown) => {
        // Unmounting before registration finishes aborts it, which rejects; any other rejection is a real failure
        if (!controller.signal.aborted) throw error
      })
    }

    return () => controller.abort()
  }, [onGraphChange])

  /**
   * Remove the links between two nodes, or connect them from the first to the second when none exist.
   *
   * @param sourceId - Id of the node the new link starts from.
   * @param targetId - Id of the node the new link ends at.
   */
  const toggleLink = (sourceId: string, targetId: string) =>
    onGraphChange((current) =>
      current.links.some((link) => linksNodes(link, sourceId, targetId))
        ? { ...current, links: current.links.filter((link) => !linksNodes(link, sourceId, targetId)) }
        : { ...current, links: [...current.links, linkCreate({ source: sourceId, target: targetId }, settings)] },
    )

  /**
   * Select a clicked node and copy its color to new nodes, so the next one added matches it. With Shift held, toggle
   * its connection to a single selected node, or add it to or take it out of a selection of several, copying nothing.
   *
   * @param id - Id of the clicked node.
   * @param shiftKey - Whether Shift was held during the click.
   */
  const handleNodeTap = (id: string, shiftKey: boolean) => {
    if (shiftKey && selectedNode && selectedNode.id !== id) return toggleLink(selectedNode.id, id)
    if (shiftKey && selectedIds.length > 1) {
      const ids = selectedIds.includes(id) ? selectedIds.filter((item) => item !== id) : [...selectedIds, id]
      return setSelection(ids.length > 0 ? { kind: 'nodes', ids } : null)
    }
    setSelection({ kind: 'nodes', ids: [id] })
    const node = graph.nodes.find((item) => item.id === id)
    if (node) onSettingsChange((current) => ({ ...current, defaultNodeColor: nodeGetColor(node) }))
  }

  /**
   * Select every node a selection box touches, replacing the selection.
   *
   * @param area - Area the box covered, in world coordinates.
   */
  const selectArea = (area: THREE.Box2) => {
    const ids = graph.nodes
      .filter((node) => {
        const [width, height] = nodeSizes[node.id] ?? NODE_DEFAULT_SIZE
        const center = new THREE.Vector2(node.x ?? 0, node.y ?? 0)
        return area.intersectsBox(new THREE.Box2().setFromCenterAndSize(center, new THREE.Vector2(width, height)))
      })
      .map((node) => node.id)
    setSelection(ids.length > 0 ? { kind: 'nodes', ids } : null)
  }

  /**
   * Move a dragged node, taking the rest of the selection along when it is part of it, so they keep their layout.
   *
   * @param id - Id of the dragged node.
   * @param x - Horizontal world coordinate the node is dragged to.
   * @param y - Vertical world coordinate the node is dragged to.
   */
  const moveNode = (id: string, x: number, y: number) =>
    onGraphChange((current) => {
      const dragged = current.nodes.find((node) => node.id === id)
      if (!dragged || selectedIds.length < 2 || !selectedIds.includes(id)) return forceGraphMoveNode(current, id, { x, y })
      return nodesMove(current, selectedIds, { x: x - (dragged.x ?? 0), y: y - (dragged.y ?? 0) })
    })

  /**
   * Frame every node in the view, so nodes moved out of sight can be brought back.
   */
  const fitView = () => {
    const bounds = new THREE.Box2()
    for (const node of graph.nodes) {
      const [width, height] = nodeSizes[node.id] ?? NODE_DEFAULT_SIZE
      const center = new THREE.Vector2(node.x ?? 0, node.y ?? 0)
      bounds.expandByPoint(center.clone().sub({ x: width / 2, y: height / 2 })).expandByPoint(center.clone().add({ x: width / 2, y: height / 2 }))
    }
    viewRef.current?.fit(bounds)
  }

  /**
   * Store a node's measured rectangle so its links attach to the node's edges.
   *
   * @param id - Id of the measured node.
   * @param size - Rectangle size that fits the node's label.
   */
  const handleNodeResize = (id: string, size: NodeSize) => setNodeSizes((current) => ({ ...current, [id]: size }))

  useEffect(() => {
    if (!selection) return

    const controller = new AbortController()
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') return setSelection(null)
        // Leave Backspace and Delete to text fields while they are focused
        if ((event.key === 'Delete' || event.key === 'Backspace') && !(event.target instanceof HTMLInputElement)) {
          onGraphChange((current) =>
            selection.kind === 'nodes' ? nodesRemove(current, selection.ids) : linkRemove(current, linkFindIndex(current, selection)),
          )
          setSelection(null)
        }
      },
      { signal: controller.signal },
    )

    return () => controller.abort()
  }, [selection, onGraphChange])

  return (
    <div className='relative size-full'>
      <Canvas
        // The open hand says the background pans; nodes and links set their own cursor while hovered
        className='cursor-grab active:cursor-grabbing'
        orthographic
        camera={{ zoom: view.zoom, position: [view.x, view.y, 5] }}
      >
        <NodesGraphViewControls
          ref={viewRef}
          view={view}
          onViewChange={onViewChange}
        />

        <NodesGraphBackground
          onClear={() => setSelection(null)}
          onAdd={addNode}
          onSelectArea={selectArea}
        />

        <NodesGraphScene
          nodes={graph.nodes}
          links={graph.links}
          sizes={nodeSizes}
          linkColor={linkColor}
          labelHaloColor={GRAPH_BACKGROUND_COLORS[theme]}
          selectedLinkIndex={selectedLinkIndex === -1 ? undefined : selectedLinkIndex}
          onSelectLink={selectLink}
        >
          {graph.nodes.map((node) => (
            <NodeBase
              key={node.id}
              label={nodeGetLabel(node)}
              color={nodeGetColor(node)}
              position={[node.x ?? 0, node.y ?? 0]}
              size={nodeSizes[node.id]}
              selected={selectedIds.includes(node.id)}
              onMove={(x, y) => moveNode(node.id, x, y)}
              onTap={(shiftKey) => handleNodeTap(node.id, shiftKey)}
              onResize={(size) => handleNodeResize(node.id, size)}
            />
          ))}
        </NodesGraphScene>
      </Canvas>

      <SafeArea
        placement='top-left'
        style={toolsStyle}
      >
        {/* narrower than its width on a narrow screen, rather than under the controls in the other corner */}
        <div
          className='flex w-64 min-w-0 flex-col gap-3 rounded-md p-3 text-sm'
          style={appChromeStyle}
        >
          <div className='grid grid-cols-2 gap-2'>
            <Button onClick={() => addNode(0, 0)}>{labels.addNode}</Button>
            {/* selected nodes stay where they are, so a layout can be tidied around them; arranged from the current graph,
            not the last render's, so a change made just before is kept */}
            <Button onClick={() => onGraphChange((current) => nodesGraphArrange(current, selectedIds))}>{labels.arrange}</Button>
          </div>

          {selectedNode && (
            <NodeEditor
              graph={graph}
              setGraph={onGraphChange}
              nodeId={selectedNode.id}
              onSelectLink={selectLink}
              onDelete={() => setSelection(null)}
              labels={labels.node}
            />
          )}

          {selectedIds.length > 1 && (
            <>
              <p className='font-medium'>{labels.selected(selectedIds.length)}</p>
              <Button
                onClick={() => {
                  onGraphChange((current) => nodesRemove(current, selectedIds))
                  setSelection(null)
                }}
              >
                {labels.deleteNodes}
              </Button>
            </>
          )}

          {selection?.kind === 'link' && selectedLinkIndex !== -1 && (
            <LinkEditor
              graph={graph}
              setGraph={onGraphChange}
              index={selectedLinkIndex}
              themeColor={linkColor}
              onReverse={() => setSelection({ kind: 'link', source: selection.target, target: selection.source })}
              onDelete={() => setSelection(null)}
              labels={labels.link}
            />
          )}
        </div>
      </SafeArea>

      <SafeArea placement='bottom-left'>
        <div
          className='flex flex-col gap-1 rounded-md p-1'
          style={appChromeStyle}
        >
          <Button
            aria-label={labels.zoomIn}
            onClick={() => viewRef.current?.zoomBy(1.25)}
          >
            +
          </Button>
          <Button
            aria-label={labels.zoomOut}
            onClick={() => viewRef.current?.zoomBy(0.8)}
          >
            −
          </Button>
          <Button
            aria-label={labels.fit}
            onClick={fitView}
          >
            ⤢
          </Button>
        </div>
      </SafeArea>
    </div>
  )
}

/**
 * Configure the nodes graph like the force graph: switch between graphs, rename or delete the shown one, choose how new
 * links look, start a new graph, and download or load content.
 *
 * @param props - Settings properties.
 * @param props.active - Graph being shown.
 * @param props.registry - Persisted list of graphs and the one shown.
 * @param props.state - Persisted content of the shown graph.
 * @param props.settingsState - Persisted defaults for new links.
 * @param props.viewState - Persisted pan and zoom of the shown graph.
 * @param props.onLoad - Called after a file replaces the shown graph's content.
 * @param props.labels - Texts of the graph.
 */
function NodesGraphSettings({
  active,
  registry,
  state,
  settingsState,
  viewState,
  onLoad,
  labels,
}: {
  active: NodesGraphEntry
  registry: PersistState<NodesGraphRegistry>
  state: PersistState<ForceGraphCoords3DRes>
  settingsState: PersistState<NodesGraphSettings>
  viewState: PersistState<NodesGraphView>
  onLoad: () => void
  labels: NodesGraphProps['labels']
}) {
  const { value, setValue } = state
  const size = { nodes: value.nodes.length, links: value.links.length }
  const text = labels.settings
  const linkText = labels.editor.link
  const validate = fileValidator(nodesGraphValidate, labels.file.invalidFile)
  const settings = settingsState.value
  const { theme } = useTheme()
  const [newLabel, setNewLabel] = useState('')
  const [confirm, confirmDialog] = useConfirm()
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
   * Rename the shown graph.
   *
   * @param label - New label.
   */
  const renameGraph = (label: string) =>
    registry.setValue((current) => ({ ...current, graphs: current.graphs.map((item) => (item.id === active.id ? { ...item, label } : item)) }))

  /**
   * Remove the shown graph after confirmation, clearing its stored content and view, and show the next remaining one.
   */
  const deleteGraph = async () => {
    const confirmed = await confirmFromMenu({
      title: text.deleteTitle(active.label),
      description: text.deleteDescription(size),
      confirmLabel: text.delete,
      confirmVariant: 'danger',
      cancelLabel: text.cancel,
    })
    if (!confirmed) return

    setValue(EMPTY_NODES_GRAPH)
    viewState.setValue(NODES_GRAPH_INITIAL_VIEW)
    registry.setValue((current) => {
      const graphs = current.graphs.filter((item) => item.id !== active.id)
      return { activeId: graphs[0]?.id ?? current.activeId, graphs: graphs.length > 0 ? graphs : current.graphs }
    })
  }

  /**
   * Start an empty graph under a fresh id and show it.
   */
  const createGraph = () => {
    const id = uuidv4()
    const label = newLabel.trim() || text.unnamed(registry.value.graphs.length + 1)
    registry.setValue((current) => ({ activeId: id, graphs: [...current.graphs, { id, label }] }))
    setNewLabel('')
  }

  return (
    <>
      {/* beside the menu, so the question stays mounted when an unpinned menu closes for it */}
      {confirmDialog}
      <PanelSettings
        label={text.menu}
        actionsRef={menuRef}
        pinKeys={{ 'data-key': NODES_GRAPH_KEY, 'data-attr': 'settings-pinned' }}
      >
        <PanelSection title={text.graphSection}>
          <CtrlSelectOption
            label={text.graph}
            value={active.id}
            options={registry.value.graphs.map((item) => ({ value: item.id, label: item.label }))}
            onChange={(activeId) => registry.setValue((current) => ({ ...current, activeId }))}
          />
          <p className='text-xs opacity-70'>{text.summary(size)}</p>
          <label className='flex flex-col gap-1'>
            {text.label}
            <Input
              value={active.label}
              maxLength={LABEL_MAX_LENGTH}
              onValueChange={(label) => renameGraph(label.slice(0, LABEL_MAX_LENGTH))}
            />
          </label>
          <Button
            // The last graph stays, so there is always one to show
            disabled={registry.value.graphs.length < 2}
            onClick={() => void deleteGraph()}
          >
            {text.deleteGraph}
          </Button>
        </PanelSection>

        <PanelSection title={text.newNodesSection}>
          <SettingColor
            label={labels.editor.node.color}
            value={settings.defaultNodeColor ?? NODE_DEFAULT_COLOR}
            onChange={(defaultNodeColor) => settingsState.setValue((current) => ({ ...current, defaultNodeColor }))}
          />
          <p className='text-xs opacity-70'>{text.newNodesHint}</p>
        </PanelSection>

        <PanelSection title={text.newLinksSection}>
          <CtrlSelectOption
            label={linkText.curve}
            value={settings.defaultCurve}
            options={LINK_CURVES.map((curve) => ({ value: curve, label: linkText.curves[curve] }))}
            onChange={(defaultCurve) => settingsState.setValue((current) => ({ ...current, defaultCurve }))}
          />
          <CtrlSelectOption
            label={linkText.animation}
            value={settings.defaultAnimation}
            options={LINK_ANIMATIONS.map((animation) => ({ value: animation, label: linkText.animations[animation] }))}
            onChange={(defaultAnimation) => settingsState.setValue((current) => ({ ...current, defaultAnimation }))}
          />
          <SettingColor
            label={linkText.color}
            value={settings.defaultLinkColor ?? LINK_THEME_COLORS[theme]}
            onChange={(defaultLinkColor) => settingsState.setValue((current) => ({ ...current, defaultLinkColor }))}
          />
          {settings.defaultLinkColor && (
            <Button onClick={() => settingsState.setValue((current) => ({ ...current, defaultLinkColor: undefined }))}>{text.followColorMode}</Button>
          )}
          <p className='text-xs opacity-70'>{text.newLinksHint}</p>
        </PanelSection>

        <PanelSection title={text.newGraphSection}>
          <label className='flex flex-col gap-1'>
            {text.label}
            <Input
              value={newLabel}
              placeholder={text.unnamed(registry.value.graphs.length + 1)}
              maxLength={LABEL_MAX_LENGTH}
              onValueChange={(label) => setNewLabel(label.slice(0, LABEL_MAX_LENGTH))}
            />
          </label>
          <Button onClick={createGraph}>{text.newGraph}</Button>
          <p className='text-xs opacity-70'>{text.newGraphNote}</p>
        </PanelSection>

        <PanelSection title={text.contentSection}>
          <JsonFileActions
            onDownload={() => downloadJson(`${toFileName(active.label)}.json`, value)}
            validate={validate}
            labels={labels.file}
            onLoad={(graph) => {
              setValue(graph)
              onLoad()
            }}
          />
        </PanelSection>
      </PanelSettings>
    </>
  )
}

/**
 * Edit the selected node's label and color, and list its links for editing or removal.
 *
 * @param props - Node editor properties.
 * @param props.graph - Current graph content.
 * @param props.setGraph - Updates the persisted graph content.
 * @param props.nodeId - Id of the node being edited.
 * @param props.onSelectLink - Selects one of the node's links for editing.
 * @param props.onDelete - Called after the node is deleted.
 * @param props.labels - Texts of the editor.
 */
export function NodeEditor({
  graph,
  setGraph,
  nodeId,
  onSelectLink,
  onDelete,
  labels,
}: {
  graph: ForceGraphCoords3DRes
  setGraph: NodesGraphSetGraph
  nodeId: string
  onSelectLink: (index: number) => void
  onDelete: () => void
  labels: NodeEditorLabels
}) {
  const node = graph.nodes.find((current) => current.id === nodeId)
  if (!node) return null

  /**
   * Replace editable fields of the node.
   *
   * @param patch - Label or color values to store on the node.
   */
  const updateNode = (patch: NodePatch) => setGraph((current) => nodePatch(current, nodeId, patch))

  const nodeLinks = graph.links.flatMap((link, index) => {
    const sourceId = linkGetNodeId(link.source)
    const targetId = linkGetNodeId(link.target)
    if (sourceId !== nodeId && targetId !== nodeId) return []
    const outgoing = sourceId === nodeId
    const other = graph.nodes.find((item) => item.id === (outgoing ? targetId : sourceId))
    return [{ index, outgoing, label: other ? nodeGetLabel(other) : '?' }]
  })

  return (
    <>
      <label className='flex flex-col gap-1'>
        {labels.label}
        <Input
          value={nodeGetLabel(node)}
          maxLength={LABEL_MAX_LENGTH}
          onValueChange={(label) => updateNode({ label: label.slice(0, LABEL_MAX_LENGTH) })}
        />
      </label>
      <label className='flex items-center justify-between gap-2'>
        {labels.color}
        <Input
          type='color'
          className='h-8 w-16 p-0'
          value={nodeGetColor(node)}
          onValueChange={(color) => updateNode({ color })}
        />
      </label>

      {nodeLinks.length > 0 && (
        <ul className='flex flex-col gap-1'>
          {nodeLinks.map(({ index, outgoing, label }) => (
            <li
              key={index}
              className='flex items-center justify-between gap-2'
            >
              <span className='truncate'>
                {outgoing ? '→' : '←'} {label}
              </span>
              <span className='flex gap-1'>
                <Button onClick={() => onSelectLink(index)}>{labels.edit}</Button>
                <Button onClick={() => setGraph((current) => linkRemove(current, index))}>{labels.remove}</Button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <Button
        onClick={() => {
          setGraph((current) => nodeRemove(current, nodeId))
          onDelete()
        }}
      >
        {labels.deleteNode}
      </Button>
    </>
  )
}

/**
 * Edit the selected link's label, color, curve and animation, reverse its direction, or remove it.
 *
 * @param props - Link editor properties.
 * @param props.graph - Current graph content.
 * @param props.setGraph - Updates the persisted graph content.
 * @param props.index - Index of the link being edited.
 * @param props.themeColor - Color shown for a link without its own.
 * @param props.onReverse - Called after the link is reversed, so the selection can follow it.
 * @param props.onDelete - Called after the link is removed.
 * @param props.labels - Texts of the editor.
 */
export function LinkEditor({
  graph,
  setGraph,
  index,
  themeColor,
  onReverse,
  onDelete,
  labels,
}: {
  graph: ForceGraphCoords3DRes
  setGraph: NodesGraphSetGraph
  index: number
  themeColor: string
  onReverse: () => void
  onDelete: () => void
  labels: LinkEditorLabels
}) {
  const link = graph.links[index]
  if (!link) return null

  const sourceId = linkGetNodeId(link.source)
  const targetId = linkGetNodeId(link.target)
  const source = graph.nodes.find((node) => node.id === sourceId)
  const target = graph.nodes.find((node) => node.id === targetId)

  /**
   * Replace editable fields of the link.
   *
   * @param patch - Values to store on the link.
   */
  const patchLink = (patch: LinkPatch) => setGraph((current) => linkUpdate(current, index, (item) => ({ ...item, ...patch })))

  return (
    <>
      <p className='font-medium'>
        {source ? nodeGetLabel(source) : '?'} → {target ? nodeGetLabel(target) : '?'}
      </p>
      <label className='flex flex-col gap-1'>
        {labels.label}
        <Input
          value={linkGetLabel(link)}
          maxLength={LABEL_MAX_LENGTH}
          onValueChange={(label) => patchLink({ label: label.slice(0, LABEL_MAX_LENGTH) })}
        />
      </label>
      <label className='flex items-center justify-between gap-2'>
        {labels.color}
        <Input
          type='color'
          className='h-8 w-16 p-0'
          value={linkGetColor(link, themeColor)}
          onValueChange={(color) => patchLink({ color })}
        />
      </label>
      <CtrlSelectOption
        label={labels.curve}
        value={linkGetCurve(link)}
        options={LINK_CURVES.map((curve) => ({ value: curve, label: labels.curves[curve] }))}
        onChange={(curve) => patchLink({ curve })}
      />
      <CtrlSelectOption
        label={labels.animation}
        value={linkGetAnimation(link)}
        options={LINK_ANIMATIONS.map((animation) => ({ value: animation, label: labels.animations[animation] }))}
        onChange={(animation) => patchLink({ animation })}
      />
      <div className='grid grid-cols-2 gap-2'>
        <Button
          onClick={() => {
            setGraph((current) => linkReverse(current, index))
            onReverse()
          }}
        >
          {labels.reverse}
        </Button>
        <Button
          onClick={() => {
            setGraph((current) => linkRemove(current, index))
            onDelete()
          }}
        >
          {labels.removeLink}
        </Button>
      </div>
    </>
  )
}

/**
 * Render an editable, pannable and zoomable node graph whose nodes, links and their appearance persist under the
 * `practic_force-directed_nodes-graph` key, with defaults for new links alongside them. Its settings switch between,
 * rename, create and delete graphs, which start with the presets and each keep their own content and view.
 *
 * @param props - Nodes graph properties.
 */
export function NodesGraph({ labels }: NodesGraphProps) {
  const initial = initialRegistry(labels.presets)
  // Counts loaded files, so the editor starts afresh on new content: no selection or measured sizes carry over
  const [loadCount, setLoadCount] = useState(0)
  const { endRef, startStyle } = useCornerClearance()

  return (
    <Persist.Root<NodesGraphRegistry>
      data-key={NODES_GRAPH_KEY}
      data-attr='graphs'
      initialValue={initial}
      format={nodesGraphRegistryFormat}
    >
      {(registry) => {
        const { activeId, graphs } = registry.value
        // A missing entry falls back to the first graph, and an emptied list to the presets
        const active = graphs.find((item) => item.id === activeId) ?? graphs[0] ?? initial.graphs[0] ?? { id: NODES_GRAPH_DEFAULT_PRESET, label: '' }
        return (
          <Persist.Root<ForceGraphCoords3DRes>
            data-key={NODES_GRAPH_KEY}
            data-attr={`graph-${active.id}`}
            initialValue={getInitialGraph(active.id)}
            format={forceGraphCoordsFormat}
          >
            {(state) => (
              <Persist.Root<NodesGraphSettings>
                data-key={NODES_GRAPH_KEY}
                data-attr='settings'
                initialValue={NODES_GRAPH_DEFAULT_SETTINGS}
                format={nodesGraphSettingsFormat}
              >
                {(settingsState) => (
                  <Persist.Root<NodesGraphView>
                    data-key={NODES_GRAPH_KEY}
                    data-attr={`view-${active.id}`}
                    initialValue={NODES_GRAPH_INITIAL_VIEW}
                    format={nodesGraphViewFormat}
                  >
                    {(viewState) => (
                      <div className='relative size-full'>
                        {/* Keyed by graph and load, so switching starts a fresh editor and camera */}
                        <NodesGraphEditor
                          key={`${active.id}-${loadCount}`}
                          graph={state.value}
                          onGraphChange={state.setValue}
                          settings={settingsState.value}
                          onSettingsChange={settingsState.setValue}
                          view={viewState.value}
                          onViewChange={(next) =>
                            viewState.setValue((current) =>
                              current.x === next.x && current.y === next.y && current.zoom === next.zoom ? current : next,
                            )
                          }
                          toolsStyle={startStyle}
                          labels={labels.editor}
                        />
                        {/* Outside the keyed editor, so the menu stays open across graphs, as the force graph's does */}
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
                            <NodesGraphSettings
                              active={active}
                              registry={registry}
                              state={state}
                              settingsState={settingsState}
                              viewState={viewState}
                              onLoad={() => setLoadCount((count) => count + 1)}
                              labels={labels}
                            />
                          </div>
                        </SafeArea>
                      </div>
                    )}
                  </Persist.Root>
                )}
              </Persist.Root>
            )}
          </Persist.Root>
        )
      }}
    </Persist.Root>
  )
}

import { appChromeStyle } from '@practic/bui/app'
import { Button, Combobox, Input } from '@practic/bui'
import { downloadJson, type ValidationResult } from '@practic/bui/lib'
import { PanelFloating, JsonFileActions, SettingNumber, CtrlSelectOption, type JsonFileActionsLabels } from '@practic/bui/widgets'
import type { PersistValue } from '@practic/bui/persist'
import type { ForceGraphNode3D, ForceGraphPosition } from '@/layout/coords'
import { useState } from 'react'
import { FORCE_GRAPH_CAMERA_TYPES, type ForceGraphCameraType, type ForceGraphView } from './force-graph-camera'
import {
  FORCE_GRAPH_MAX_DISTANCE,
  FORCE_GRAPH_MAX_NODES,
  FORCE_GRAPH_MIN_DISTANCE,
  FORCE_GRAPH_MIN_NODES,
  forceGraphValidateFile,
  type ForceGraphFile,
  type ForceGraphGeneration,
} from './force-graph-generations'
import forceGraphHelp from './help/force-graph.md?raw'
import { LABEL_MAX_LENGTH } from './nodes-graph-data'

/** Every gesture and shortcut of the force graph, as Markdown, for a help dialog of the caller's own. */
export const FORCE_GRAPH_HELP: string = forceGraphHelp

/** Texts of {@link ForceGraphNodeSearch}. */
export type ForceGraphNodeSearchLabels = {
  /** Accessible name of the search field. */
  name: string
  placeholder: string
  /** Shown when no label matches what was typed. */
  noMatch: string
  /** Shown when no node has a label to search. */
  noneLabelled: string
}

/** Texts of {@link ForceGraphNodePanel}. */
export type ForceGraphNodePanelLabels = {
  /** The panel's title, and what its button shows. */
  title: string
  coordinates: string
  label: string
  /** Placeholder of a read-only node's empty label. */
  noLabel: string
  /** Shown under a clicked, read-only node. */
  editHint: string
  /** Shown before any node is clicked. */
  emptyHint: string
}

/** Texts of {@link ForceGraphGenerateForm}. */
export type ForceGraphGenerateFormLabels = {
  nodes: string
  linkDistance: string
  label: string
  /** The label a graph gets when none is typed, shown as the field's placeholder. */
  unnamed: (count: number) => string
  generate: string
  /** Explains that each node count and link distance pair is one stored graph. */
  note: string
}

/** Texts of {@link ForceGraphCameraSettings}. */
export type ForceGraphCameraSettingsLabels = {
  type: string
  /** Name of each camera type. */
  types: Record<ForceGraphCameraType, string>
  fieldOfView: string
}

/** Texts of {@link ForceGraphFileActions}. */
export type ForceGraphFileActionsLabels = JsonFileActionsLabels & {
  /** Why a JSON file that is not a force graph was refused. */
  invalidFile: string
}

/**
 * A file validator whose refusals the user reads in the caller's words: the validators explain a refusal in English,
 * for code.
 *
 * @param validate - Validator of the file's content.
 * @param invalidFile - Why a JSON file that is not a graph was refused, in the caller's words.
 */
export function fileValidator<T>(validate: (value: PersistValue) => ValidationResult<T>, invalidFile: string) {
  return (value: PersistValue): ValidationResult<T> => {
    const result = validate(value)
    return result.ok ? result : { ok: false, error: invalidFile }
  }
}

/** A labelled node offered by the search. */
type ForceGraphSearchItem = { id: string; label: string }

// labels in alphabetical order, ignoring case and reading numbers whole, so "node 2" comes before "node 10"
const labelCollator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

/**
 * Find a node by its label and pick it to fly there, as if it had been clicked. Only labelled nodes are listed, in
 * alphabetical order, and the list narrows as you type rather than rendering every match. The node being shown, picked
 * here or clicked in the graph, is checked.
 * @param props - Search properties.
 * @param props.nodes - Nodes of the shown graph.
 * @param props.shownNodeId - Id of the node shown in the node panel, if any.
 * @param props.onPick - Receives the id of the picked node.
 * @param props.labels - Texts of the search.
 */
export function ForceGraphNodeSearch({
  nodes,
  shownNodeId,
  onPick,
  labels,
}: {
  nodes: ForceGraphNode3D[]
  shownNodeId: string | null
  onPick: (nodeId: string) => void
  labels: ForceGraphNodeSearchLabels
}) {
  const items = nodes
    .flatMap((node): ForceGraphSearchItem[] => (node.label ? [{ id: node.id, label: node.label }] : []))
    .sort((a, b) => labelCollator.compare(a.label, b.label))

  return (
    <Combobox.Root<ForceGraphSearchItem>
      items={items}
      value={items.find((item) => item.id === shownNodeId) ?? null}
      limit={50}
      itemToStringLabel={(item) => item.label}
      isItemEqualToValue={(item, value) => item.id === value.id}
      onValueChange={(item) => {
        if (item) onPick(item.id)
      }}
    >
      <Combobox.Input
        aria-label={labels.name}
        placeholder={labels.placeholder}
        // shrinks on a narrow screen, so it stays clear of the controls in the other corner
        style={{ ...appChromeStyle, width: '14rem', minWidth: '6rem' }}
      />
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4}>
          <Combobox.Popup>
            <Combobox.Empty>{items.length > 0 ? labels.noMatch : labels.noneLabelled}</Combobox.Empty>
            <Combobox.List>
              {(item: ForceGraphSearchItem) => (
                <Combobox.Item
                  key={item.id}
                  value={item}
                >
                  <Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
                  {item.label}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}

/**
 * Show where a node sits: read only for a clicked node, and for a double-clicked one following it while it is dragged
 * and letting it be labelled. Pinned, it stays open across selections and reloads.
 * @param props - Node panel properties.
 * @param props.node - Shown node, or nothing before one is clicked.
 * @param props.editable - Whether the node was double-clicked, so its label can be changed.
 * @param props.position - Coordinates shown, which run ahead of the node's stored ones while it is dragged.
 * @param props.open - Whether the panel is open.
 * @param props.onOpenChange - Called when the panel opens or closes.
 * @param props.onLabelChange - Receives the node's id and its new label; only an editable node can be labelled.
 * @param props.pinKey - Storage key the panel keeps its pin under; without one, the pin lasts while it is mounted.
 * @param props.labels - Texts of the panel.
 */
export function ForceGraphNodePanel({
  pinKey,
  node,
  editable,
  position,
  open,
  onOpenChange,
  onLabelChange,
  labels,
}: {
  pinKey?: string
  node: ForceGraphNode3D | undefined
  editable: boolean
  position: ForceGraphPosition | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
  onLabelChange?: (nodeId: string, label: string) => void
  labels: ForceGraphNodePanelLabels
}) {
  return (
    <PanelFloating
      title={labels.title}
      trigger={{ style: appChromeStyle, children: labels.title }}
      pinKeys={pinKey ? { 'data-key': pinKey, 'data-attr': 'node-pinned' } : undefined}
      overrides={{ propsPositioner: { align: 'start' } }}
      open={open}
      onOpenChange={onOpenChange}
      // pressing the canvas to drag the node must not close the coordinates it is meant to follow
      disablePointerDismissal
    >
      {node ? (
        <>
          <p className='text-xs opacity-70'>{node.id}</p>
          <dl
            aria-label={labels.coordinates}
            className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 tabular-nums'
          >
            {(['x', 'y', 'z'] as const).map((axis) => (
              <div
                key={axis}
                className='contents'
              >
                <dt className='uppercase opacity-70'>{axis}</dt>
                <dd data-axis={axis}>{position?.[axis]?.toFixed(2) ?? '–'}</dd>
              </div>
            ))}
          </dl>
          <label className='flex flex-col gap-1'>
            {labels.label}
            <Input
              value={node.label ?? ''}
              readOnly={!editable}
              maxLength={LABEL_MAX_LENGTH}
              placeholder={editable ? node.id : labels.noLabel}
              onValueChange={(label) => onLabelChange?.(node.id, label.slice(0, LABEL_MAX_LENGTH))}
            />
          </label>
          {!editable && <p className='text-xs opacity-70'>{labels.editHint}</p>}
        </>
      ) : (
        <p className='text-xs opacity-70'>{labels.emptyHint}</p>
      )}
    </PanelFloating>
  )
}

/**
 * Collect the node count, link distance and label of a graph to generate, or to switch to when it already exists.
 * @param props - Generation form properties.
 * @param props.generation - Graph whose settings prefill the form.
 * @param props.onGenerate - Receives the chosen settings.
 * @param props.labels - Texts of the form.
 */
export function ForceGraphGenerateForm({
  generation,
  onGenerate,
  labels,
}: {
  generation: ForceGraphGeneration
  onGenerate: (settings: Pick<ForceGraphGeneration, 'count' | 'distance' | 'label'>) => void
  labels: ForceGraphGenerateFormLabels
}) {
  const [count, setCount] = useState(generation.count)
  const [distance, setDistance] = useState(generation.distance)
  const [label, setLabel] = useState('')

  return (
    <>
      <SettingNumber
        label={labels.nodes}
        value={count}
        min={FORCE_GRAPH_MIN_NODES}
        max={FORCE_GRAPH_MAX_NODES}
        step={1000}
        onChange={(next) => setCount(Math.round(next))}
      />
      <SettingNumber
        label={labels.linkDistance}
        value={distance}
        min={FORCE_GRAPH_MIN_DISTANCE}
        max={FORCE_GRAPH_MAX_DISTANCE}
        step={5}
        onChange={setDistance}
      />
      <label className='flex flex-col gap-1'>
        {labels.label}
        <Input
          value={label}
          maxLength={LABEL_MAX_LENGTH}
          placeholder={labels.unnamed(count)}
          onValueChange={(next) => setLabel(next.slice(0, LABEL_MAX_LENGTH))}
        />
      </label>
      <Button onClick={() => onGenerate({ count, distance, label: label.trim() })}>{labels.generate}</Button>
      <p className='text-xs opacity-70'>{labels.note}</p>
    </>
  )
}

/**
 * Choose how the force graph camera projects: perspective, with its field of view, or orthographic.
 * @param props - Camera settings properties.
 * @param props.view - Current camera view.
 * @param props.onViewChange - Receives the view with the new camera settings.
 * @param props.labels - Texts of the settings.
 */
export function ForceGraphCameraSettings({
  view,
  onViewChange,
  labels,
}: {
  view: ForceGraphView
  onViewChange: (view: ForceGraphView) => void
  labels: ForceGraphCameraSettingsLabels
}) {
  return (
    <>
      <CtrlSelectOption
        label={labels.type}
        value={view.camera}
        options={FORCE_GRAPH_CAMERA_TYPES.map((value) => ({ value, label: labels.types[value] }))}
        onChange={(camera) => onViewChange({ ...view, camera })}
      />
      {view.camera === 'perspective' && (
        <SettingNumber
          label={labels.fieldOfView}
          value={view.fov}
          min={10}
          max={120}
          onChange={(fov) => onViewChange({ ...view, fov })}
        />
      )}
    </>
  )
}

/**
 * Download a force graph file, or load one, validated by {@link forceGraphValidateFile}.
 * @param props - File action properties.
 * @param props.file - Content to download, or nothing while there is none.
 * @param props.fileName - Name suggested for the downloaded file.
 * @param props.onLoad - Receives a loaded file that passed validation.
 * @param props.labels - Texts of the buttons, and why a file was refused.
 */
export function ForceGraphFileActions({
  file,
  fileName,
  onLoad,
  labels,
}: {
  file: ForceGraphFile | undefined
  fileName: string
  onLoad: (file: ForceGraphFile) => void
  labels: ForceGraphFileActionsLabels
}) {
  return (
    <JsonFileActions
      onDownload={file && (() => downloadJson<ForceGraphFile>(fileName, file))}
      validate={fileValidator(forceGraphValidateFile, labels.invalidFile)}
      onLoad={onLoad}
      labels={labels}
    />
  )
}

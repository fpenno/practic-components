import type { ForceGraphCoords3DRes, ForceGraphPosition } from '@/layout/coords'
import { TransformControls, type CameraControls as CameraControlsHandle } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import type { Object3D, Vector3 } from 'three'
import { flyToPoint, ForceGraphCamera, ForceGraphCameraControls, FORCE_GRAPH_INITIAL_VIEW, type ForceGraphView } from './force-graph-camera'
import {
  FORCE_GRAPH_NODE_SIZE,
  ForceGraphGeometries,
  ForceGraphLabelPlacer,
  ForceGraphLabels,
  forceGraphGetSceneLabels,
  forceGraphToPosition,
  type ForceGraphGeometriesHandle,
  type ForceGraphGeometriesProps,
} from './force-graph-geometries'

/** Commands a {@link ForceGraphCanvas} takes from UI outside it. */
export type ForceGraphCanvasHandle = {
  /** Treat a node as clicked, such as when it is picked from a search: fly to it and report it to `onNodeClick`. */
  clickNode: (nodeId: string) => void
  /** End the moving of the selected node. */
  deselect: () => void
}

export type ForceGraphCanvasProps = Pick<
  ForceGraphGeometriesProps,
  'geometry' | 'size' | 'scale' | 'palette' | 'getNodeColor' | 'linkColor' | 'rotate'
> & {
  /** Laid-out graph to draw, in graph units, such as a layout's JSON. */
  graph: ForceGraphCoords3DRes
  /** Camera view, {@link FORCE_GRAPH_INITIAL_VIEW} by default; the camera moves when a different one is given. */
  view?: ForceGraphView
  /** Receives the view the camera settles in after the user orbits, pans or zooms. */
  onViewChange?: (view: ForceGraphView) => void
  /** Receives a clicked node's id and world position, after the camera starts flying to it. */
  onNodeClick?: (nodeId: string, point: Vector3) => void
  /** Makes nodes movable: a double-click selects one to drag, and this receives where it was dropped. */
  onNodeMove?: (nodeId: string, position: ForceGraphPosition) => void
  /** Receives where the selected node is dragged, before it is dropped. */
  onNodeDrag?: (nodeId: string, position: ForceGraphPosition) => void
  /** Receives the id of the node selected to move, or `null` when the selection ends. */
  onSelectedNodeChange?: (nodeId: string | null) => void
  /** Exposes `clickNode` and `deselect`. */
  ref?: Ref<ForceGraphCanvasHandle>
  /** More of the scene, such as lights or meshes of the caller's own, drawn with the graph. */
  children?: ReactNode
}

/**
 * Draw a laid-out graph in 3D with nothing stored and no panels: a camera to orbit, pan and zoom, nodes that fly the
 * camera to them when clicked, labels beneath labelled nodes, and, with `onNodeMove`, nodes moved by double-clicking
 * and dragging. Escape ends a selection. It fills its parent.
 * @param props - Canvas properties; the drawing ones are passed to {@link ForceGraphGeometries}.
 */
export function ForceGraphCanvas({
  graph,
  view = FORCE_GRAPH_INITIAL_VIEW,
  onViewChange,
  onNodeClick,
  onNodeMove,
  onNodeDrag,
  onSelectedNodeChange,
  ref,
  children,
  ...drawing
}: ForceGraphCanvasProps) {
  const geometriesRef = useRef<ForceGraphGeometriesHandle>(null)
  const targetRef = useRef<Object3D>(null!)
  const controlsRef = useRef<CameraControlsHandle>(null)
  const labelLayerRef = useRef<HTMLDivElement>(null)
  // double-clicked, so it can be moved
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  // where the selected node is being dragged, until the move is committed, so its label follows
  const [dragPosition, setDragPosition] = useState<ForceGraphPosition | null>(null)

  /**
   * End the moving of the selected node, if any, and report it.
   */
  const deselect = () => {
    geometriesRef.current?.deselect()
    setSelectedNodeId(null)
    if (selectedNodeId !== null) onSelectedNodeChange?.(null)
  }

  // the key listener is added once, so it calls the latest deselect
  const handleEscape = useEffectEvent(deselect)

  useEffect(() => {
    const controller = new AbortController()
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') handleEscape()
      },
      { signal: controller.signal },
    )

    return () => controller.abort()
  }, [])

  useImperativeHandle(ref, () => ({
    clickNode: (nodeId) => geometriesRef.current?.clickNode(nodeId),
    deselect,
  }))

  const sceneLabels = forceGraphGetSceneLabels(
    graph.nodes,
    selectedNodeId !== null && dragPosition ? { nodeId: selectedNodeId, position: dragPosition } : undefined,
    drawing.scale,
  )

  return (
    <div className='relative size-full'>
      <Canvas>
        <ForceGraphCamera view={view} />

        <ambientLight intensity={0.85 * Math.PI} />
        <directionalLight
          position={[150, 150, 150]}
          intensity={Math.PI}
        />

        <ForceGraphGeometries
          {...drawing}
          geometriesCoords={graph}
          targetRef={targetRef}
          ref={geometriesRef}
          len={graph.nodes.length}
          onSelect={
            onNodeMove &&
            ((nodeId) => {
              setSelectedNodeId(nodeId)
              onSelectedNodeChange?.(nodeId)
            })
          }
          onClickInstance={(nodeId, point) => {
            if (controlsRef.current) flyToPoint(controlsRef.current, point)
            // clicking another node ends the editing of the selected one
            if (nodeId !== selectedNodeId) deselect()
            onNodeClick?.(nodeId, point)
          }}
          onMove={(nodeId, position) => {
            onNodeMove?.(nodeId, position)
            setDragPosition(null)
          }}
        />

        <ForceGraphLabelPlacer
          labels={sceneLabels}
          layerRef={labelLayerRef}
          nodeSize={drawing.size ? Math.min(...drawing.size) : FORCE_GRAPH_NODE_SIZE}
        />

        {/* Switching camera type replaces the default camera, so the controls are rebuilt around the new one */}
        <ForceGraphCameraControls
          key={view.camera}
          view={view}
          onViewChange={onViewChange}
          controlsRef={controlsRef}
        />

        {selectedNodeId !== null && (
          <TransformControls
            mode='translate'
            object={targetRef}
            onObjectChange={() => {
              geometriesRef.current?.syncSelectedInstance()
              const position = forceGraphToPosition(targetRef.current.position, drawing.scale)
              setDragPosition(position)
              onNodeDrag?.(selectedNodeId, position)
            }}
            onMouseUp={() => geometriesRef.current?.commitSelectedInstance()}
            // enabled={hasSelectedBox}
            // visible={hasSelectedBox}
          />
        )}

        {children}
      </Canvas>
      <ForceGraphLabels
        labels={sceneLabels}
        ref={labelLayerRef}
      />
    </div>
  )
}

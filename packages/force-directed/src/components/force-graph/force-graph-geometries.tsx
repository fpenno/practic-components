import { appChromeStyle } from '@practic/bui/app'
import { useFrame, useThree, type ThreeElements, type ThreeEvent } from '@react-three/fiber'
import niceColors from 'nice-color-palettes'
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type Ref, type RefObject } from 'react'
import * as THREE from 'three'
import { linkGetNodeId, type ForceGraphCoords3DRes, type ForceGraphNode3D } from '@/layout/coords'
import { FORCE_GRAPH_GEOMETRIES, type ForceGraphGeometryComponent, type ForceGraphGeometryType } from './force-graph-instances'
import { isHexColor } from './nodes-graph-data'

const o3d = new THREE.Object3D()
/** Scene units per graph unit: a layout's coordinates are multiplied by it to place nodes. */
export const FORCE_GRAPH_SCALE = 0.01
/** Edge length of a node's geometry, in scene units. */
export const FORCE_GRAPH_NODE_SIZE = 0.15
/** Colours nodes without their own are picked from, the same for each node every time. */
export const FORCE_GRAPH_PALETTE: readonly string[] = niceColors[17] ?? []
/** A label shows once its node is drawn at least this many pixels wide, so distant labels never crowd the graph. */
export const FORCE_GRAPH_LABEL_MIN_NODE_PIXELS = 24
/** Labels hang this many node sizes below a node's centre, clearing a randomly rotated box's corners. */
export const FORCE_GRAPH_LABEL_OFFSET = 0.75
const projected = new THREE.Vector3()
// pixels the pointer may travel between press and release for a click to count, rather than ending a drag of the view
const CLICK_MAX_TRAVEL = 4

/**
 * Derive a stable pseudo-random number from a seed, so an instance keeps its color and rotation whenever the graph is
 * rebuilt, such as after a node is moved or labelled.
 * @param seed - Value the number is derived from.
 * @returns A number from 0 up to, but excluding, 1.
 */
function seededUnit(seed: number) {
  return ((Math.imul(seed + 12345, 1664525) + 1013904223) >>> 0) / 4294967296
}

/**
 * Convert a position in the graph group's local space back into the graph's own coordinates.
 * @param position - Local position of an instance.
 * @param scale - Scene units per graph unit the graph is drawn at.
 */
export function forceGraphToPosition({ x, y, z }: THREE.Vector3, scale = FORCE_GRAPH_SCALE) {
  return { x: x / scale, y: y / scale, z: z / scale }
}

export type ForceGraphGeometriesHandle = {
  commitSelectedInstance: () => void
  deselect: () => void
  syncSelectedInstance: () => void
  /** Treat a node as clicked, such as when it is picked from a search, reporting it through `onClickInstance`. */
  clickNode: (nodeId: string) => void
}

export type ForceGraphGeometriesProps = {
  /** Laid-out graph, in graph units. */
  geometriesCoords: ForceGraphCoords3DRes
  /** Object `TransformControls` move for a double-clicked node; only needed when nodes can be moved. */
  targetRef?: RefObject<THREE.Object3D>
  /** Number of instances, at least the number of nodes. */
  len?: number
  /** Called with the id of the node double-clicked to be moved. */
  onSelect?: (nodeId: string) => void
  /** Called with the id and world position of a clicked node, such as to fly the camera to it. */
  onClickInstance?: (nodeId: string, position: THREE.Vector3) => void
  /** Called with graph-space coordinates when a moved instance is committed. */
  onMove?: (nodeId: string, position: { x: number; y: number; z: number }) => void
  /** Exposes selection and click commands. */
  ref?: Ref<ForceGraphGeometriesHandle>
  /** Size of a node's geometry, in scene units. */
  size?: [number, number, number]
  /** A geometry of {@link FORCE_GRAPH_GEOMETRIES} by name, or a component of the caller's own. */
  geometry?: ForceGraphGeometryType | ForceGraphGeometryComponent
  /** Scene units per graph unit, {@link FORCE_GRAPH_SCALE} by default. */
  scale?: number
  /** Colours nodes without their own are picked from. */
  palette?: readonly string[]
  /** Colour of one node; without one, a `#rrggbb` `color` on the node, or else the palette, colours it. */
  getNodeColor?: (node: ForceGraphNode3D, index: number) => string | undefined
  /** Colour of the links. */
  linkColor?: THREE.ColorRepresentation
  /** Whether each node is turned by its own fixed angle, so boxes and tetrahedrons do not all face the same way. */
  rotate?: boolean
} & Omit<ThreeElements['group'], 'ref'>

/**
 * Draw a graph's nodes as instances of one geometry, its links as lines, and report clicks, double-clicks and moves.
 * @param props - Geometry properties; the rest go to the group holding the instances.
 */
export function ForceGraphGeometries({
  geometriesCoords,
  targetRef: outerTargetRef,
  len = 1000,
  onSelect,
  onClickInstance,
  onMove,
  ref: geometriesRef,
  size = [FORCE_GRAPH_NODE_SIZE, FORCE_GRAPH_NODE_SIZE, FORCE_GRAPH_NODE_SIZE],
  geometry = 'box',
  scale = FORCE_GRAPH_SCALE,
  palette = FORCE_GRAPH_PALETTE,
  getNodeColor,
  linkColor = 'white',
  rotate = true,
  ...props
}: ForceGraphGeometriesProps) {
  const innerTargetRef = useRef<THREE.Object3D>(null!)
  const targetRef = outerTargetRef ?? innerTargetRef
  const ref = useRef<THREE.InstancedMesh>(null!)
  const outlinesRef = useRef<THREE.InstancedMesh>(null!)
  const linksRef = useRef<THREE.LineSegments>(null!)
  const linkVerticesByInstanceRef = useRef<number[][]>([])
  const selectedInstanceRef = useRef<number | null>(null)
  const canvas = useThree((three) => three.gl.domElement)

  // the pointer cursor is set on hover, so it must not outlive the instances it was set for
  useEffect(
    () => () => {
      canvas.style.removeProperty('cursor')
    },
    [canvas],
  )

  const { nodes } = geometriesCoords
  const colors = useMemo(() => {
    const color = new THREE.Color()
    return new Float32Array(
      Array.from({ length: len }, (_, index) => {
        const node = nodes[index]
        const ownColor = node && (getNodeColor?.(node, index) ?? (isHexColor(node.color) ? node.color : undefined))
        const paletteColor = ownColor ?? palette[Math.floor(seededUnit(index) * palette.length)]
        if (!paletteColor) throw new Error('Expected color palette is unavailable')
        return color.set(paletteColor).toArray()
      }).flat(),
    )
  }, [getNodeColor, len, nodes, palette])

  useLayoutEffect(() => {
    const { nodes, links } = geometriesCoords
    // console.log({ nodes, links })

    const nodesById = new Map(nodes.map((node, index) => [node.id, { index, node }]))
    const linkPositions = new Float32Array(links.length * 6)
    const linkVerticesByInstance = Array.from({ length: nodes.length }, () => [] as number[])
    let positionIndex = 0

    for (const link of links) {
      const source = nodesById.get(linkGetNodeId(link.source))
      const target = nodesById.get(linkGetNodeId(link.target))
      if (!source || !target) continue

      linkVerticesByInstance[source.index]?.push(positionIndex / 3)
      linkPositions[positionIndex++] = (source.node.x ?? 0) * scale
      linkPositions[positionIndex++] = (source.node.y ?? 0) * scale
      linkPositions[positionIndex++] = (source.node.z ?? 0) * scale
      linkVerticesByInstance[target.index]?.push(positionIndex / 3)
      linkPositions[positionIndex++] = (target.node.x ?? 0) * scale
      linkPositions[positionIndex++] = (target.node.y ?? 0) * scale
      linkPositions[positionIndex++] = (target.node.z ?? 0) * scale
    }

    linkVerticesByInstanceRef.current = linkVerticesByInstance
    linksRef.current.geometry.setAttribute('position', new THREE.BufferAttribute(linkPositions, 3))
    linksRef.current.geometry.setDrawRange(0, positionIndex / 3)
    linksRef.current.geometry.computeBoundingSphere()

    for (let idx = 0; idx < nodes.length; idx++) {
      const node = nodes[idx]
      if (!node) break

      // seeded past the colors' seeds, so rotation and color vary independently
      if (rotate) o3d.rotation.set(seededUnit(len + idx * 3), seededUnit(len + idx * 3 + 1), seededUnit(len + idx * 3 + 2))
      else o3d.rotation.set(0, 0, 0)
      o3d.position.set((node.x ?? 0) * scale, (node.y ?? 0) * scale, (node.z ?? 0) * scale)
      o3d.updateMatrix()
      ref.current.setMatrixAt(idx, o3d.matrix)
    }

    ref.current.instanceMatrix.needsUpdate = true
    // Raycasting culls against the bounding sphere, so it must cover the current instance positions
    ref.current.computeBoundingSphere()
    // Re-use geometry + instance matrix
    outlinesRef.current.geometry = ref.current.geometry
    outlinesRef.current.instanceMatrix = ref.current.instanceMatrix
  }, [geometriesCoords, geometry, len, rotate, scale])

  /**
   * Apply a transform to one graph instance and each of its connected link endpoints.
   * @param instanceId - Index of the graph instance to update.
   * @param position - New position in the graph group's local coordinates.
   * @param quaternion - Rotation retained by the translated instance.
   * @param scale - Scale retained by the translated instance.
   */
  const updateInstanceTransform = (instanceId: number, position: THREE.Vector3, quaternion: THREE.Quaternion, scale: THREE.Vector3) => {
    const mesh = ref.current
    o3d.matrix.compose(position, quaternion, scale)
    mesh.setMatrixAt(instanceId, o3d.matrix)
    mesh.instanceMatrix.needsUpdate = true

    const linkPositions = linksRef.current.geometry.getAttribute('position')
    for (const vertexIndex of linkVerticesByInstanceRef.current[instanceId] ?? []) {
      linkPositions.setXYZ(vertexIndex, position.x, position.y, position.z)
    }
    linkPositions.needsUpdate = true
  }

  /**
   * Copy the selected TransformControls target back into its graph instance.
   */
  const syncSelectedInstance = () => {
    const instanceId = selectedInstanceRef.current
    if (instanceId === null) return

    const target = targetRef.current
    updateInstanceTransform(instanceId, target.position, target.quaternion, target.scale)
  }

  /**
   * Report the selected instance's current position in graph coordinates so it can be persisted.
   */
  const commitSelectedInstance = () => {
    const instanceId = selectedInstanceRef.current
    const node = instanceId === null ? undefined : geometriesCoords.nodes[instanceId]
    if (!node) return

    onMove?.(node.id, forceGraphToPosition(targetRef.current.position, scale))
  }

  /**
   * Clear the selected graph instance.
   */
  const deselect = () => {
    selectedInstanceRef.current = null
  }

  /**
   * Select the clicked graph instance as the TransformControls target.
   * @param event - Click event containing the intersected instance.
   */
  const handleSelect = (event: ThreeEvent<MouseEvent>) => {
    const node = event.instanceId === undefined ? undefined : geometriesCoords.nodes[event.instanceId]
    if (event.instanceId === undefined || !node) return

    event.stopPropagation()
    const mesh = ref.current
    const position = new THREE.Vector3()
    const quaternion = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    mesh.getMatrixAt(event.instanceId, o3d.matrix)
    o3d.matrix.decompose(position, quaternion, scale)

    selectedInstanceRef.current = event.instanceId
    targetRef.current.position.copy(position)
    targetRef.current.quaternion.copy(quaternion)
    targetRef.current.scale.copy(scale)
    targetRef.current.updateMatrix()
    targetRef.current.updateMatrixWorld(true)
    onSelect?.(node.id)
  }

  /**
   * Report where the clicked instance sits in the world, unless the click ended a drag of the view.
   * @param event - Click event containing the intersected instance.
   */
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    const node = event.instanceId === undefined ? undefined : geometriesCoords.nodes[event.instanceId]
    if (event.instanceId === undefined || !node || event.delta > CLICK_MAX_TRAVEL) return

    event.stopPropagation()
    reportClick(event.instanceId)
  }

  /**
   * Report a node as clicked, with where its instance sits in the world.
   * @param index - Instance index of the node, which is its index in the graph's nodes.
   */
  const reportClick = (index: number) => {
    const node = geometriesCoords.nodes[index]
    if (!node) return
    const mesh = ref.current
    mesh.getMatrixAt(index, o3d.matrix)
    onClickInstance?.(node.id, new THREE.Vector3().setFromMatrixPosition(o3d.matrix).applyMatrix4(mesh.matrixWorld))
  }

  useImperativeHandle(geometriesRef, () => ({
    commitSelectedInstance,
    deselect,
    syncSelectedInstance,
    clickNode: (nodeId) => reportClick(geometriesCoords.nodes.findIndex((node) => node.id === nodeId)),
  }))

  const GraphGeometry = typeof geometry === 'string' ? FORCE_GRAPH_GEOMETRIES[geometry] : geometry

  return (
    <GraphGeometry
      groupProps={props}
      targetRef={targetRef}
      ref={ref}
      len={len}
      instanceHandlers={{
        onClick: handleClick,
        onDoubleClick: handleSelect,
        // every instance is clickable, so the pointer shows over any of them
        onPointerOver: () => canvas.style.setProperty('cursor', 'pointer'),
        onPointerOut: () => canvas.style.removeProperty('cursor'),
      }}
      size={size}
      colors={colors}
      outlinesRef={outlinesRef}
      linksRef={linksRef}
      linkColor={linkColor}
    />
  )
}

/** A node's label and where the node sits in scene units. */
export type ForceGraphSceneLabel = { nodeId: string; text: string; position: THREE.Vector3 }

/**
 * Collect the labelled nodes with their scene positions.
 * @param nodes - Graph nodes; only labelled ones are kept.
 * @param moving - Node being dragged and its position, so its label follows before the move is stored.
 * @param moving.nodeId - Id of the dragged node.
 * @param moving.position - Graph coordinates the node is dragged to.
 * @param scale - Scene units per graph unit the graph is drawn at.
 */
export function forceGraphGetSceneLabels(
  nodes: ForceGraphNode3D[],
  moving?: { nodeId: string; position: Pick<ForceGraphNode3D, 'x' | 'y' | 'z'> },
  scale = FORCE_GRAPH_SCALE,
): ForceGraphSceneLabel[] {
  return nodes.flatMap((node) => {
    if (!node.label) return []
    const { x = 0, y = 0, z = 0 } = node.id === moving?.nodeId ? moving.position : node
    return [{ nodeId: node.id, text: node.label, position: new THREE.Vector3(x, y, z).multiplyScalar(scale) }]
  })
}

/**
 * Lay the node labels over the canvas as page text, hidden until {@link ForceGraphLabelPlacer} places the ones close
 * enough to read. One layer holds them all, so thousands of labels cost no React work while the camera moves.
 * @param props - Label layer properties.
 * @param props.labels - Labels to lay out, in the order the placer receives them.
 * @param props.ref - Receives the layer, whose children the placer moves.
 */
export function ForceGraphLabels({ labels, ref }: { labels: ForceGraphSceneLabel[]; ref: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      className='pointer-events-none absolute inset-0 overflow-hidden'
    >
      {labels.map(({ nodeId, text }) => (
        <div
          key={nodeId}
          data-node-label={nodeId}
          className='absolute top-0 left-0 rounded px-1.5 py-0.5 text-xs whitespace-nowrap select-none'
          style={{ ...appChromeStyle, display: 'none' }}
        >
          {text}
        </div>
      ))}
    </div>
  )
}

/**
 * Place every label of a {@link ForceGraphLabels} layer centred beneath its node each frame, showing it only while the
 * node is drawn large enough for its label to belong to it, and hiding labels of nodes behind the camera.
 * @param props - Placer properties.
 * @param props.labels - Labels in the order the layer renders them.
 * @param props.layerRef - Label layer laid over the canvas.
 * @param props.nodeSize - Size of a node in scene units, as drawn by the geometries.
 * @param props.minNodePixels - Width, in pixels, a node must be drawn at for its label to show.
 * @param props.offset - How many node sizes a label hangs below its node's centre.
 */
export function ForceGraphLabelPlacer({
  labels,
  layerRef,
  nodeSize = FORCE_GRAPH_NODE_SIZE,
  minNodePixels = FORCE_GRAPH_LABEL_MIN_NODE_PIXELS,
  offset = FORCE_GRAPH_LABEL_OFFSET,
}: {
  labels: ForceGraphSceneLabel[]
  layerRef: RefObject<HTMLDivElement | null>
  nodeSize?: number
  minNodePixels?: number
  offset?: number
}) {
  useFrame(({ camera, size }) => {
    const layer = layerRef.current
    if (!layer) return
    // pixels one scene unit spans at a distance of one unit from a perspective camera
    const perspectiveScale = camera instanceof THREE.PerspectiveCamera ? size.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) : 0

    labels.forEach(({ position }, index) => {
      const element = layer.children[index]
      if (!(element instanceof HTMLElement)) return

      const nodePixels =
        camera instanceof THREE.OrthographicCamera ? nodeSize * camera.zoom : (nodeSize * perspectiveScale) / camera.position.distanceTo(position)
      projected.copy(position).project(camera)
      const visible = nodePixels >= minNodePixels && Math.abs(projected.z) < 1
      element.style.display = visible ? '' : 'none'
      if (!visible) return

      const x = ((projected.x + 1) / 2) * size.width
      const y = ((1 - projected.y) / 2) * size.height + nodePixels * offset
      element.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`
    })
  })

  return null
}

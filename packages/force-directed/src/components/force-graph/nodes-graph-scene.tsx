import { Line, Text, useCursor } from '@react-three/drei'
import { useFrame, useThree, type ThreeElements, type ThreeEvent } from '@react-three/fiber'
import { useDrag } from '@use-gesture/react'
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { OrbitControls, type Line2, type LineSegments2 } from 'three-stdlib'
import { linkGetNodeId, type ForceGraphLink3D, type ForceGraphNode3D } from '@/layout/coords'
import { BASE_ZOOM } from './nodes-graph-view'
import { linkGetAnimation, linkGetColor, linkGetCurve, linkGetLabel, type LinkAnimation, type LinkCurve } from './nodes-graph-data'

/** Width and height of a node rectangle in world units. */
export type NodeSize = [number, number]

export const NODE_DEFAULT_SIZE: NodeSize = [1, 0.5]
const ARROW_RADIUS = 0.12
// Width in pixels of the invisible line that takes a link's clicks, much wider than the line drawn
const LINK_HIT_WIDTH = 12
const LABEL_LINE_HEIGHT = 1.2
const LABEL_MAX_LINES = 3
const LABEL_SHRINK_STEP = 0.9

/**
 * The part of troika's synced text that label fitting reads. drei and troika type the synced text as `any`;
 * `blockBounds` is `[minX, minY, maxX, maxY]` of the laid-out text, as documented by troika's `TypesetResult`.
 */
type SyncedText = {
  /** Layout result of the latest sync. */
  textRenderInfo: { blockBounds: [number, number, number, number] } | null
}

type NodeRect = { center: THREE.Vector3; halfSize: THREE.Vector2 }

type RectSide = { point: THREE.Vector3; normal: THREE.Vector3 }

type LinkPath = {
  id: string
  index: number
  points: THREE.Vector3[]
  arrowPosition: THREE.Vector3
  arrowRotation: number
  labelPosition: THREE.Vector3
  label: string
  color: string
  curve: LinkCurve
  animation: LinkAnimation
}

/**
 * Convert CSS rem to world units for an orthographic camera, so label sizes follow the page's root font size.
 *
 * @param rem - Size in rem.
 * @param zoom - Camera zoom, in pixels per world unit.
 */
function remToWorld(rem: number, zoom: number) {
  return (rem * parseFloat(getComputedStyle(document.documentElement).fontSize)) / zoom
}

/**
 * Turn a pointer position on the page into graph coordinates.
 *
 * @param canvas - The graph's canvas, which may not start at the page origin, so positions are taken from its bounds.
 * @param camera - Camera the graph is seen through.
 * @param x - Horizontal page position, in pixels.
 * @param y - Vertical page position, in pixels.
 */
export function toWorldPoint(canvas: HTMLCanvasElement, camera: THREE.Camera, x: number, y: number) {
  const rect = canvas.getBoundingClientRect()
  const point = new THREE.Vector3(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1, 0).unproject(camera)
  return new THREE.Vector2(point.x, point.y)
}

/**
 * Lighten an item's own color for its highlight, so a hovered or selected node or link still shows its color and
 * animation while being edited.
 *
 * @param color - Color of the node or link.
 */
function getHighlightColor(color: string) {
  return `#${new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.5).getHexString()}`
}

/**
 * Pick dark or light label text for a node fill, so labels stay legible on any node color without an outline.
 *
 * @param background - Node fill color.
 */
function getReadableTextColor(background: string) {
  const { r, g, b } = new THREE.Color(background)
  // relative luminance of the (linear) color; above it, dark text contrasts better than white
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#1f1f1f' : '#ffffff'
}

/**
 * Find where the ray from a rectangle's center toward a point leaves the rectangle.
 *
 * @param rect - Rectangle the ray starts in.
 * @param toward - Point the ray points at.
 */
function getBoundaryPoint(rect: NodeRect, toward: THREE.Vector3) {
  const direction = toward.clone().sub(rect.center)
  const scale = Math.min(rect.halfSize.x / Math.abs(direction.x), rect.halfSize.y / Math.abs(direction.y))
  return Number.isFinite(scale) ? rect.center.clone().addScaledVector(direction, scale) : rect.center.clone()
}

/**
 * Pick the facing edges of two rectangles, so curves leave and enter perpendicular to an edge.
 *
 * @param source - Rectangle the link starts from.
 * @param target - Rectangle the link ends at.
 */
function getFacingSides(source: NodeRect, target: NodeRect): [RectSide, RectSide] {
  const delta = target.center.clone().sub(source.center)
  const horizontal = Math.abs(delta.x) / (source.halfSize.x + target.halfSize.x) >= Math.abs(delta.y) / (source.halfSize.y + target.halfSize.y)

  if (horizontal) {
    const sign = Math.sign(delta.x) || 1
    return [
      { point: source.center.clone().add({ x: sign * source.halfSize.x, y: 0, z: 0 }), normal: new THREE.Vector3(sign, 0, 0) },
      { point: target.center.clone().add({ x: -sign * target.halfSize.x, y: 0, z: 0 }), normal: new THREE.Vector3(-sign, 0, 0) },
    ]
  }

  const sign = Math.sign(delta.y) || 1
  return [
    { point: source.center.clone().add({ x: 0, y: sign * source.halfSize.y, z: 0 }), normal: new THREE.Vector3(0, sign, 0) },
    { point: target.center.clone().add({ x: 0, y: -sign * target.halfSize.y, z: 0 }), normal: new THREE.Vector3(0, -sign, 0) },
  ]
}

/**
 * Sample the path of a link between two node rectangles for the given curve type.
 *
 * @param curve - Shape of the link.
 * @param source - Rectangle the link starts from.
 * @param target - Rectangle the link ends at, where its arrow points.
 */
function getLinkPoints(curve: LinkCurve, source: NodeRect, target: NodeRect) {
  if (curve === 'straight') return [getBoundaryPoint(source, target.center), getBoundaryPoint(target, source.center)]

  const [start, end] = getFacingSides(source, target)
  const chord = end.point.clone().sub(start.point)
  const reach = chord.length() / 2

  switch (curve) {
    case 'quadratic': {
      // Bow the curve sideways by a quarter of its length, like an arc
      const control = start.point
        .clone()
        .addScaledVector(chord, 0.5)
        .add({ x: -chord.y * 0.25, y: chord.x * 0.25, z: 0 })
      return new THREE.QuadraticBezierCurve3(start.point, control, end.point).getPoints(32)
    }
    case 'cubic':
      return new THREE.CubicBezierCurve3(
        start.point,
        start.point.clone().addScaledVector(start.normal, reach),
        end.point.clone().addScaledVector(end.normal, reach),
        end.point,
      ).getPoints(32)
    case 'step': {
      const middle = start.point.clone().addScaledVector(chord, 0.5)
      const bendsAlongX = start.normal.x !== 0
      return [
        start.point,
        bendsAlongX ? new THREE.Vector3(middle.x, start.point.y, 0) : new THREE.Vector3(start.point.x, middle.y, 0),
        bendsAlongX ? new THREE.Vector3(middle.x, end.point.y, 0) : new THREE.Vector3(end.point.x, middle.y, 0),
        end.point,
      ]
    }
  }
}

/**
 * Find the point halfway along a polyline, where a link label sits.
 *
 * @param points - Polyline vertices.
 */
function getPolylineMidpoint(points: THREE.Vector3[]) {
  const lengths = points.slice(1).map((point, index) => point.distanceTo(points[index] ?? point))
  let remaining = lengths.reduce((total, length) => total + length, 0) / 2

  for (const [index, length] of lengths.entries()) {
    const from = points[index]
    const to = points[index + 1]
    if (!from || !to) break
    if (remaining <= length) return from.clone().lerp(to, length === 0 ? 0 : remaining / length)
    remaining -= length
  }

  return points[0]?.clone() ?? new THREE.Vector3()
}

export type NodesGraphSceneProps = {
  /** Nodes whose x and y coordinates anchor the links. */
  nodes: ForceGraphNode3D[]
  /** Links drawn from source to target. */
  links: ForceGraphLink3D[]
  /** Measured node rectangle sizes, so links attach to node edges. */
  sizes: Record<string, NodeSize>
  /** Color of links without their own. */
  linkColor: string
  /** Background color drawn around link labels so they read over the lines. */
  labelHaloColor: string
  /** Index of the highlighted link. */
  selectedLinkIndex?: number
  /** Called with a link's index when it is clicked. */
  onSelectLink: (index: number) => void
  /** Node elements rendered above the links. */
  children: ReactNode
}

/**
 * Draw the links between graph nodes, each with its own curve, color, label, animation and target arrow, rendering the
 * nodes themselves as children.
 *
 * @param props - Graph connection properties.
 */
export function NodesGraphScene({ nodes, links, sizes, linkColor, labelHaloColor, selectedLinkIndex, onSelectLink, children }: NodesGraphSceneProps) {
  const paths = useMemo(() => {
    const rects = new Map(
      nodes.map((node) => {
        const [width, height] = sizes[node.id] ?? NODE_DEFAULT_SIZE
        return [node.id, { center: new THREE.Vector3(node.x ?? 0, node.y ?? 0, 0), halfSize: new THREE.Vector2(width / 2, height / 2) }]
      }),
    )
    const nextPaths: LinkPath[] = []

    links.forEach((link, index) => {
      const sourceId = linkGetNodeId(link.source)
      const targetId = linkGetNodeId(link.target)
      const source = rects.get(sourceId)
      const target = rects.get(targetId)
      if (!source || !target || sourceId === targetId) return

      const curve = linkGetCurve(link)
      const points = getLinkPoints(curve, source, target)
      const tip = points.at(-1)
      const beforeTip = points.at(-2)
      if (!tip || !beforeTip) return

      // End the line at the arrow's center so the arrow, not the line cap, touches the target edge
      const direction = tip.clone().sub(beforeTip).normalize()
      const arrowPosition = tip.clone().addScaledVector(direction, -ARROW_RADIUS)
      nextPaths.push({
        id: `${sourceId}:${targetId}:${index}`,
        index,
        points: [...points.slice(0, -1), arrowPosition],
        arrowPosition,
        arrowRotation: Math.atan2(direction.y, direction.x),
        labelPosition: getPolylineMidpoint(points),
        label: linkGetLabel(link),
        color: linkGetColor(link, linkColor),
        curve,
        animation: linkGetAnimation(link),
      })
    })

    return nextPaths
  }, [nodes, links, sizes, linkColor])

  return (
    <>
      {paths.map((path) => (
        <GraphLink
          key={path.id}
          path={path}
          haloColor={labelHaloColor}
          selected={path.index === selectedLinkIndex}
          onSelect={() => onSelectLink(path.index)}
        />
      ))}
      {children}
    </>
  )
}

/**
 * Render one link's line, arrow and label, and run its animation.
 *
 * @param props - Link rendering properties.
 * @param props.path - Precomputed geometry and appearance of the link.
 * @param props.haloColor - Background color drawn around the label.
 * @param props.selected - Whether the link is highlighted as the current selection.
 * @param props.onSelect - Called when the line or its label is clicked.
 */
function GraphLink({ path, haloColor, selected, onSelect }: { path: LinkPath; haloColor: string; selected: boolean; onSelect: () => void }) {
  const lineRef = useRef<Line2 | LineSegments2>(null)
  const { animation, color, label, points } = path
  const canvas = useThree((three) => three.gl.domElement)
  const [hovered, setHovered] = useState(false)
  // The pointing hand while hovered, since links are clicked rather than dragged; leaving, or the link being removed,
  // restores the canvas's own open hand
  useCursor(hovered, 'pointer', '', canvas)

  useFrame(({ clock }, delta) => {
    const material = lineRef.current?.material
    if (!material) return
    if (animation === 'flow') material.dashOffset -= delta * 10
    if (animation === 'pulse') material.opacity = 0.3 + 0.35 * (1 + Math.sin(clock.elapsedTime * 4))
  })

  /**
   * Select the link without letting the click reach the background, which clears the selection.
   *
   * @param event - Click event on the line or label.
   */
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect()
  }

  const lineWidth = selected ? 3 : 1.5

  return (
    <group>
      {/* Like a node's border: a wider, lighter line of its own color behind it, faint while hovered, fuller selected */}
      {(hovered || selected) && (
        <Line
          points={points}
          color={getHighlightColor(color)}
          lineWidth={lineWidth + (selected ? 6 : 4)}
          transparent
          opacity={selected ? 1 : 0.7}
          depthWrite={false}
        />
      )}
      {animation === 'flow' && (
        <Line
          points={points}
          color={color}
          lineWidth={lineWidth}
          transparent
          opacity={0.25}
        />
      )}
      <Line
        // Dashing is compiled into the line material, so a new animation needs a new material
        key={animation}
        ref={lineRef}
        points={points}
        color={color}
        lineWidth={lineWidth}
        dashed={animation === 'flow'}
        dashScale={50}
        dashSize={2}
        gapSize={10}
        transparent={animation === 'pulse'}
      />
      {/* The drawn line is a pixel or two wide, too thin to click, so a wider invisible copy takes the clicks */}
      <Line
        points={points}
        lineWidth={LINK_HIT_WIDTH}
        transparent
        opacity={0}
        depthWrite={false}
        onClick={handleClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      />
      <mesh
        position={[path.arrowPosition.x, path.arrowPosition.y, 0.6]}
        rotation-z={path.arrowRotation}
      >
        {/* A three-segment circle is a triangle with one vertex pointing along +x */}
        <circleGeometry args={[ARROW_RADIUS, 3]} />
        <meshBasicMaterial color={color} />
      </mesh>
      {label && (
        // drei's Text suspends while it lays out its glyphs, and a suspended canvas holds back the page around it, so
        // each label waits on its own rather than delaying the caller's update
        <Suspense fallback={null}>
          <Text
            position={[path.labelPosition.x, path.labelPosition.y, 0.7]}
            fontSize={0.15}
            maxWidth={2}
            textAlign='center'
            color={color}
            outlineWidth={0.02}
            outlineColor={haloColor}
            onClick={handleClick}
          >
            {label}
          </Text>
        </Suspense>
      )}
    </group>
  )
}

export type NodeBaseProps = Omit<ThreeElements['mesh'], 'position'> & {
  /** Text shown on the node. */
  label: string
  /** Fill color of the node. */
  color?: string
  /** Node x and y coordinates in world units. */
  position: [number, number]
  /** Rectangle size last reported through `onResize`. */
  size?: NodeSize
  /** Whether the node is highlighted as the current selection. */
  selected?: boolean
  /** Receives the new world coordinates while the node is dragged. */
  onMove: (x: number, y: number) => void
  /** Called when the node is clicked without dragging, with whether Shift was held. */
  onTap: (shiftKey: boolean) => void
  /** Receives the rectangle size that fits the laid-out label. */
  onResize: (size: NodeSize) => void
}

/**
 * Render a draggable, selectable graph node as a rectangle that grows to fit its label. The label wraps within 10rem
 * over at most three lines, and its font shrinks when it still does not fit.
 *
 * @param props - Node properties.
 */
export function NodeBase({
  color = 'black',
  label,
  position,
  size = NODE_DEFAULT_SIZE,
  selected = false,
  onMove,
  onTap,
  onResize,
  ...props
}: NodeBaseProps) {
  const { camera, gl } = useThree()
  // Read on demand, since handlers mutate the controls and hook results must stay untouched
  const getThree = useThree((three) => three.get)
  const hoveredRef = useRef(false)
  const draggingRef = useRef(false)
  const dragOffsetRef = useRef(new THREE.Vector2())

  // Measured against the base zoom rather than the current one, so labels scale with the view like everything else
  const [rem] = useState(() => remToWorld(1, BASE_ZOOM))
  const maxLabelWidth = 10 * rem
  const minFontSize = 0.5 * rem
  // The shrunk font size belongs to the label it was fitted for; a new label starts again from full size
  const [labelFit, setLabelFit] = useState({ label, fontSize: rem })
  const fontSize = labelFit.label === label ? labelFit.fontSize : rem
  const canShrink = fontSize > minFontSize

  // Drag n drop, hover
  const [hovered, setHovered] = useState(false)

  // Set on the canvas, so leaving the node falls back to the canvas's own open hand rather than an arrow
  useCursor(hovered, 'grab', '', gl.domElement)

  /**
   * Stop the view controls from panning while the pointer is over or dragging this node. Panning is blocked before a
   * press reaches the controls, because disabling them mid-gesture leaves their pointer tracking stuck.
   *
   * @param blocked - Whether background panning is blocked.
   */
  const blockPanning = (blocked: boolean) => {
    const { controls } = getThree()
    if (controls instanceof OrbitControls) controls.enablePan = !blocked
  }

  // A node removed while hovered or dragged must not leave panning blocked
  useEffect(
    () => () => {
      const { controls } = getThree()
      if (controls instanceof OrbitControls) controls.enablePan = true
    },
    [getThree],
  )

  const bind = useDrag(
    ({ tap, first, down, intentional, shiftKey, xy: [x, y] }) => {
      // A tap arrives as a single event without `last`, so whether the button is held is what tells a drag apart
      draggingRef.current = down
      if (!down && !hoveredRef.current) blockPanning(false)
      if (tap) return onTap(shiftKey)

      getThree().gl.domElement.style.cursor = down ? 'grabbing' : 'grab'
      const point = toWorldPoint(gl.domElement, camera, x, y)

      // Keep the grab point under the pointer instead of snapping the node center to it
      if (first) dragOffsetRef.current.set(point.x - position[0], point.y - position[1])
      if (intentional) onMove(point.x - dragOffsetRef.current.x, point.y - dragOffsetRef.current.y)
    },
    { filterTaps: true },
  )

  /**
   * Shrink the label while it overflows, then report the rectangle size that fits it.
   *
   * @param text - Synced troika text holding the laid-out label bounds.
   */
  const handleLabelSync = ({ textRenderInfo }: SyncedText) => {
    if (!textRenderInfo) return

    const [minX, minY, maxX, maxY] = textRenderInfo.blockBounds
    const width = maxX - minX
    const height = maxY - minY
    const lines = Math.round(height / (fontSize * LABEL_LINE_HEIGHT))
    if (canShrink && (lines > LABEL_MAX_LINES || width > maxLabelWidth + 1e-6)) {
      setLabelFit({ label, fontSize: Math.max(minFontSize, fontSize * LABEL_SHRINK_STEP) })
      return
    }

    const nextSize: NodeSize = [Math.max(width + rem, 3 * rem), height + 0.7 * rem]
    if (Math.abs(nextSize[0] - size[0]) > 1e-6 || Math.abs(nextSize[1] - size[1]) > 1e-6) onResize(nextSize)
  }

  const highlighted = hovered || selected

  return (
    <mesh
      {...bind()}
      position={[...position, 0.1]}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onPointerOver={() => {
        hoveredRef.current = true
        setHovered(true)
        blockPanning(true)
      }}
      onPointerOut={() => {
        hoveredRef.current = false
        setHovered(false)
        if (!draggingRef.current) blockPanning(false)
      }}
      {...props}
    >
      <planeGeometry args={size} />
      <meshBasicMaterial color={color} />
      {highlighted && (
        <mesh position-z={-0.01}>
          <planeGeometry args={[size[0] + (selected ? 0.16 : 0.1), size[1] + (selected ? 0.16 : 0.1)]} />
          <meshBasicMaterial
            color={getHighlightColor(color)}
            transparent
            opacity={selected ? 1 : 0.7}
          />
        </mesh>
      )}
      {/* drei's Text suspends while it lays out its glyphs, and a suspended canvas holds back the page around it, so the
      label waits on its own rather than delaying the caller's update */}
      <Suspense fallback={null}>
        <Text
          position-z={0.01}
          fontSize={fontSize}
          lineHeight={LABEL_LINE_HEIGHT}
          maxWidth={maxLabelWidth}
          textAlign='center'
          anchorX='center'
          anchorY='middle'
          // Break inside words only once the font cannot shrink any further
          overflowWrap={canShrink ? 'normal' : 'break-word'}
          color={getReadableTextColor(color)}
          onSync={handleLabelSync}
        >
          {label}
        </Text>
      </Suspense>
    </mesh>
  )
}

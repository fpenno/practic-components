import { MapControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useCallback, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import * as THREE from 'three'
import { type MapControls as MapControlsImpl } from 'three-stdlib'

/** Camera zoom, in pixels per world unit, that node layout and label sizes are measured against. */
export const BASE_ZOOM = 80
const MIN_ZOOM = 2
const MAX_ZOOM = 400
const FIT_MARGIN = 0.85

/** Where the nodes graph camera looks and how far it is zoomed. */
export type NodesGraphView = { x: number; y: number; zoom: number }

export const NODES_GRAPH_INITIAL_VIEW: NodesGraphView = { x: 0, y: 0, zoom: BASE_ZOOM }

/** Commands the view controls accept from UI outside the canvas. */
export type NodesGraphViewHandle = {
  zoomBy: (factor: number) => void
  fit: (bounds: THREE.Box2) => void
}

/**
 * Pan the nodes graph by dragging its background and zoom it toward the cursor with the wheel, saving the view when
 * an interaction ends.
 *
 * @param props - View control properties.
 * @param props.view - Persisted view, applied when the controls mount.
 * @param props.onViewChange - Receives the view after each pan, zoom or command.
 * @param props.ref - Exposes zoom and fit commands.
 */
export function NodesGraphViewControls({
  view,
  onViewChange,
  ref,
}: {
  view: NodesGraphView
  onViewChange: (view: NodesGraphView) => void
  ref?: Ref<NodesGraphViewHandle>
}) {
  const controlsRef = useRef<MapControlsImpl>(null)
  // Camera and size are read on demand, since the commands mutate the camera and hook results must stay untouched
  const getThree = useThree((three) => three.get)
  // The target only seeds the controls; afterwards they own it, and the view is read back from them
  const [initialTarget] = useState<[number, number, number]>(() => [view.x, view.y, 0])

  /**
   * Report the controls' current target and the camera zoom.
   */
  const commitView = () => {
    const { camera } = getThree()
    const controls = controlsRef.current
    if (!controls || !(camera instanceof THREE.OrthographicCamera)) return
    onViewChange({ x: controls.target.x, y: controls.target.y, zoom: camera.zoom })
  }

  // drei reconnects the controls whenever their event callbacks change, and a reconnect during a gesture (dragging a
  // node re-renders this component on every move) strands the gesture's pointer and stops all later panning, so the
  // end handler stays one function that calls the latest commit
  const commitViewRef = useRef(commitView)
  useLayoutEffect(() => {
    commitViewRef.current = commitView
  })
  const handleEnd = useCallback(() => commitViewRef.current(), [])

  /**
   * Center the camera on a point at a zoom level, keeping it looking straight at the graph plane.
   *
   * @param x - Horizontal world coordinate to center.
   * @param y - Vertical world coordinate to center.
   * @param zoom - Zoom level, clamped to the supported range.
   */
  const applyView = (x: number, y: number, zoom: number) => {
    const { camera } = getThree()
    const controls = controlsRef.current
    if (!controls || !(camera instanceof THREE.OrthographicCamera)) return

    camera.zoom = THREE.MathUtils.clamp(zoom, MIN_ZOOM, MAX_ZOOM)
    camera.position.set(x, y, camera.position.z)
    camera.updateProjectionMatrix()
    controls.target.set(x, y, 0)
    controls.update()
    commitView()
  }

  useImperativeHandle(ref, () => ({
    zoomBy: (factor) => {
      const { camera } = getThree()
      const target = controlsRef.current?.target
      if (target && camera instanceof THREE.OrthographicCamera) applyView(target.x, target.y, camera.zoom * factor)
    },
    fit: (bounds) => {
      if (bounds.isEmpty()) return applyView(NODES_GRAPH_INITIAL_VIEW.x, NODES_GRAPH_INITIAL_VIEW.y, NODES_GRAPH_INITIAL_VIEW.zoom)
      const center = bounds.getCenter(new THREE.Vector2())
      const extent = bounds.getSize(new THREE.Vector2())
      const { size } = getThree()
      applyView(center.x, center.y, Math.min(size.width / extent.x, size.height / extent.y) * FIT_MARGIN)
    },
  }))

  return (
    <MapControls
      ref={controlsRef}
      makeDefault
      target={initialTarget}
      enableRotate={false}
      // Without inertia the view stops where the pointer is released, which is also the view that gets saved
      enableDamping={false}
      screenSpacePanning
      zoomToCursor
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      onEnd={handleEnd}
    />
  )
}

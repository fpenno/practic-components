import { CameraControls, OrthographicCamera, PerspectiveCamera, type CameraControls as CameraControlsHandle } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, type RefObject } from 'react'
import { OrthographicCamera as ThreeOrthographicCamera, Vector3, type Camera } from 'three'

/** How far from a clicked node the camera stops, in scene units, unless it is already closer. */
export const FORCE_GRAPH_FLY_TO_DISTANCE = 2

/** How the force graph camera can project; the caller's labels name each. */
export const FORCE_GRAPH_CAMERA_TYPES = ['perspective', 'orthographic'] as const

export type ForceGraphCameraType = (typeof FORCE_GRAPH_CAMERA_TYPES)[number]

/** Where the force graph camera is and looks, and how it projects: field of view in perspective, zoom otherwise. */
export type ForceGraphView = {
  position: [number, number, number]
  target: [number, number, number]
  camera: ForceGraphCameraType
  fov: number
  zoom: number
}

export const FORCE_GRAPH_INITIAL_VIEW: ForceGraphView = {
  position: [0, 0, 20],
  target: [0, 0, 0],
  camera: 'perspective',
  fov: 50,
  zoom: 50,
}

/**
 * Compare camera views without replacing persisted state with equivalent arrays.
 * @param left - First camera view to compare.
 * @param right - Second camera view to compare.
 * @returns Whether both camera positions, targets and zoom levels match.
 */
function areForceGraphViewsEqual(left: ForceGraphView, right: ForceGraphView) {
  return (
    left.zoom === right.zoom &&
    left.position.every((coordinate, index) => coordinate === right.position[index]) &&
    left.target.every((coordinate, index) => coordinate === right.target[index])
  )
}

/**
 * Read where the camera controls currently place the camera.
 * @param controls - Camera controls to read.
 * @param camera - Controlled camera; orthographic cameras dolly by zooming, so their zoom is part of the view.
 * @param current - View whose camera settings are kept.
 */
function readControlsView(controls: CameraControlsHandle, camera: Camera, current: ForceGraphView): ForceGraphView {
  const position = controls.getPosition(new Vector3(), false)
  const target = controls.getTarget(new Vector3(), false)
  return {
    ...current,
    position: [position.x, position.y, position.z],
    target: [target.x, target.y, target.z],
    zoom: camera instanceof ThreeOrthographicCamera ? camera.zoom : current.zoom,
  }
}

/**
 * Render the camera a view asks for, perspective or orthographic, as the scene's default camera.
 * @param props - Camera properties.
 * @param props.view - View whose camera type, position, field of view and zoom are used.
 */
export function ForceGraphCamera({ view }: { view: ForceGraphView }) {
  return view.camera === 'orthographic' ? (
    <OrthographicCamera
      makeDefault
      position={view.position}
      zoom={view.zoom}
      far={2000}
    />
  ) : (
    <PerspectiveCamera
      makeDefault
      position={view.position}
      fov={view.fov}
    />
  )
}

/**
 * Orbit, pan and zoom the force graph camera, moving it to a view it is given and reporting the view it settles in.
 * Switching camera type replaces the default camera, so render it keyed by `view.camera`.
 * @param props - Camera control properties.
 * @param props.view - View to show; the controls move there when it differs from where they are.
 * @param props.onViewChange - Receives the view once the camera stops, when it differs from `view`.
 * @param props.controlsRef - Receives the camera controls, such as to fly the camera somewhere.
 */
export function ForceGraphCameraControls({
  view,
  onViewChange,
  controlsRef,
}: {
  view: ForceGraphView
  onViewChange?: (view: ForceGraphView) => void
  controlsRef: RefObject<CameraControlsHandle | null>
}) {
  const camera = useThree((three) => three.camera)

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    if (areForceGraphViewsEqual(readControlsView(controls, camera, view), view)) return

    void controls.setLookAt(...view.position, ...view.target, false)
    if (camera instanceof ThreeOrthographicCamera) void controls.zoomTo(view.zoom, false)
  }, [camera, controlsRef, view])

  return (
    <CameraControls
      makeDefault
      ref={controlsRef}
      // saved once the camera has stopped, not when it first slows below the rest threshold, short of where it ends
      onSleep={() => {
        const controls = controlsRef.current
        if (!controls) return

        const nextView = readControlsView(controls, camera, view)
        if (!areForceGraphViewsEqual(view, nextView)) onViewChange?.(nextView)
      }}
    />
  )
}

/**
 * Fly the camera to a point, keeping the direction it looks from and closing in to `distance`.
 * @param controls - Camera controls to move.
 * @param point - World position to look at.
 * @param distance - How far from the point the camera stops, unless it is already closer.
 */
export function flyToPoint(controls: CameraControlsHandle, point: Vector3, distance = FORCE_GRAPH_FLY_TO_DISTANCE) {
  const offset = controls.getPosition(new Vector3()).sub(controls.getTarget(new Vector3()))
  offset.setLength(Math.min(offset.length(), distance))
  void controls.setLookAt(...point.clone().add(offset).toArray(), ...point.toArray(), true)
}

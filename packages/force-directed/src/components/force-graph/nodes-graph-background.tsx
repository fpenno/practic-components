import { Line } from '@react-three/drei'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { toWorldPoint } from './nodes-graph-scene'

const SELECTION_COLOR = '#3b82f6'

/**
 * Take what reaches the graph's background rather than a node or link: a click clears the selection, a double-click
 * adds a node, and a drag with Shift held draws a selection box (a drag without it pans the view instead).
 *
 * @param props - Background properties.
 * @param props.onClear - Called when the background is clicked.
 * @param props.onAdd - Called with the world point the background was double-clicked at.
 * @param props.onSelectArea - Called with the area a selection box covered, in world coordinates.
 */
export function NodesGraphBackground({
  onClear,
  onAdd,
  onSelectArea,
}: {
  onClear: () => void
  onAdd: (x: number, y: number) => void
  onSelectArea: (area: THREE.Box2) => void
}) {
  // Read on demand, since drawing changes the canvas's cursor and hook results must stay untouched
  const getThree = useThree((three) => three.get)
  const [box, setBox] = useState<{ start: THREE.Vector2; end: THREE.Vector2 } | null>(null)
  // Listeners of a box being drawn, removed when it is released or the graph unmounts mid-drag
  const drawingRef = useRef<AbortController | null>(null)

  useEffect(() => () => drawingRef.current?.abort(), [])

  /**
   * Start a selection box when Shift is held, following the pointer on the page so nodes it passes over do not
   * interrupt it.
   *
   * @param event - Press on the background.
   */
  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (!event.shiftKey || event.button !== 0) return
    const { camera, gl } = getThree()
    const start = new THREE.Vector2(event.point.x, event.point.y)
    setBox({ start, end: start })
    // A crosshair while drawing, instead of the closed hand that says the view pans
    gl.domElement.style.cursor = 'crosshair'

    const controller = new AbortController()
    drawingRef.current = controller
    window.addEventListener('pointermove', (move) => setBox({ start, end: toWorldPoint(gl.domElement, camera, move.clientX, move.clientY) }), {
      signal: controller.signal,
    })
    window.addEventListener(
      'pointerup',
      (up) => {
        controller.abort()
        gl.domElement.style.cursor = ''
        setBox(null)
        onSelectArea(new THREE.Box2().setFromPoints([start, toWorldPoint(gl.domElement, camera, up.clientX, up.clientY)]))
      },
      { signal: controller.signal },
    )
  }

  return (
    <>
      <mesh
        position-z={-1}
        onPointerDown={handlePointerDown}
        // A drag, which pans or draws a box, ends in a click too; only a click that stayed put clears
        onClick={(event) => {
          if (event.delta <= 2) onClear()
        }}
        onDoubleClick={(event) => onAdd(event.point.x, event.point.y)}
      >
        <planeGeometry args={[100_000, 100_000]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      {box && (
        <group position-z={0.95}>
          <mesh position={[(box.start.x + box.end.x) / 2, (box.start.y + box.end.y) / 2, 0]}>
            <planeGeometry args={[Math.abs(box.end.x - box.start.x), Math.abs(box.end.y - box.start.y)]} />
            <meshBasicMaterial
              color={SELECTION_COLOR}
              transparent
              opacity={0.12}
              depthWrite={false}
            />
          </mesh>
          <Line
            points={[
              [box.start.x, box.start.y, 0],
              [box.end.x, box.start.y, 0],
              [box.end.x, box.end.y, 0],
              [box.start.x, box.end.y, 0],
              [box.start.x, box.start.y, 0],
            ]}
            color={SELECTION_COLOR}
            lineWidth={1}
          />
        </group>
      )}
    </>
  )
}

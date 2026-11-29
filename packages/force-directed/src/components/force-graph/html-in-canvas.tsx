import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef, type PropsWithChildren } from 'react'
import { createRoot } from 'react-dom/client'
import * as THREE from 'three'
import { installHtmlInCanvasPolyfill } from 'three-html-render/polyfill'
import { ThreeHTMLRenderer } from 'three-html-render/renderer'

declare global {
  interface WebGLRenderingContext {
    texElementImage2D(target: number, level: number, internalformat: number, format: number, type: number, element: HTMLElement): void
  }

  interface WebGL2RenderingContext {
    texElementImage2D(target: number, level: number, internalformat: number, format: number, type: number, element: HTMLElement): void
  }
}

installHtmlInCanvasPolyfill()

const htmlWebGLPrototypes = [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]
for (const prototype of htmlWebGLPrototypes) {
  if (prototype.texElementImage2D.length === 3) {
    // The function is inspected here, not called without its WebGL receiver.
    // eslint-disable-next-line @typescript-eslint/unbound-method
    Object.defineProperty(prototype.texElementImage2D, 'length', { value: 6 })
  }
}

/**
 * Bind React-rendered HTML to a plane inside the React Three Fiber scene.
 */
export function HtmlInCanvas({ children }: PropsWithChildren) {
  const meshRef = useRef<THREE.Mesh>(null)
  const rendererRef = useRef<ThreeHTMLRenderer>(null)
  const { camera, gl } = useThree()
  const canvasRef = useRef(gl.domElement)

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return

    const canvas = canvasRef.current
    const host = document.createElement('div')
    const htmlRoot = createRoot(host)
    const renderer = new ThreeHTMLRenderer()

    canvas.setAttribute('layoutsubtree', '')
    renderer.connect(canvas, camera, gl)
    canvas.appendChild(host)

    const overlay = renderer.addObject(host, mesh)
    const overlayHost = Array.from(document.querySelectorAll<HTMLElement>('[data-html-in-canvas-host]')).find((element) => element.contains(host))
    const previousOverlayPointerEvents = overlayHost?.style.pointerEvents

    if (overlayHost) overlayHost.style.pointerEvents = 'none'
    host.style.pointerEvents = 'auto'
    rendererRef.current = renderer
    htmlRoot.render(children)

    return () => {
      const texture = renderer.getTexture(host)
      texture?.dispose()

      renderer.overlayRenderer.remove(overlay)
      renderer.overlayRenderer.disconnect()
      rendererRef.current = null

      htmlRoot.unmount()

      if (overlayHost) overlayHost.style.pointerEvents = previousOverlayPointerEvents ?? ''
      if (canvas.contains(host)) canvas.removeChild(host)
      canvas.removeAttribute('layoutsubtree')
    }
  }, [camera, gl, children])

  useFrame(() => rendererRef.current?.update())

  return (
    <mesh
      ref={meshRef}
      position={[0, 5, 0]}
    >
      <planeGeometry args={[3, 2]} />
      <meshBasicMaterial toneMapped={false} />
    </mesh>
  )
}

/**
 *
 * @returns
 */
export function HtmlInCanvasDemo() {
  return (
    <HtmlInCanvas>
      <div className='w-fit h-auto p-3'>HTML in Canvas!</div>
    </HtmlInCanvas>
  )
}

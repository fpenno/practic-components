import { MeshEdgesMaterial, MeshEdgesMaterialElement } from '@/lib/three/mesh-edges-material'
import type { ThreeElements } from '@react-three/fiber'
import type { ReactNode, RefObject } from 'react'
import * as THREE from 'three'

export { MeshEdgesMaterial }

export type GraphInstancesProps = {
  groupProps: Omit<ThreeElements['group'], 'ref'>
  targetRef: RefObject<THREE.Object3D>
  ref: RefObject<THREE.InstancedMesh>
  len: number
  /** Pointer handlers of the instanced mesh, such as selecting the clicked instance. */
  instanceHandlers?: Pick<ThreeElements['instancedMesh'], 'onClick' | 'onDoubleClick' | 'onPointerOver' | 'onPointerOut'>
  outlinesRef: RefObject<THREE.InstancedMesh>
  linksRef: RefObject<THREE.LineSegments>
  /** Colour of the links. */
  linkColor: THREE.ColorRepresentation
  /** Geometry rendered for every graph node. */
  geometry: ReactNode
  /** Material used by the outline instances. */
  outlineMaterial: ReactNode
}

export type GraphGeometryProps = Omit<GraphInstancesProps, 'geometry' | 'outlineMaterial'> & {
  size: [number, number, number]
  colors: Float32Array<ArrayBuffer>
}

/**
 * Render graph nodes as instanced boxes with edge outlines.
 * @param props - Box graph rendering properties.
 */
export const GraphBoxes = (props: GraphGeometryProps) => {
  const { colors, size, ...instanceProps } = props

  return (
    <GraphInstances
      {...instanceProps}
      geometry={
        <boxGeometry args={size}>
          <instancedBufferAttribute
            attach='attributes-color'
            args={[colors, 3]}
          />
        </boxGeometry>
      }
      outlineMaterial={
        <MeshEdgesMaterialElement
          transparent
          polygonOffset
          polygonOffsetFactor={-10}
          size={size}
          color='black'
          thickness={0.001}
          smoothness={0.005}
        />
      }
    />
  )
}

/**
 * Render graph nodes as instanced spheres with wireframe outlines.
 * @param props - Sphere graph rendering properties.
 */
export const GraphSpheres = (props: GraphGeometryProps) => {
  const { colors, size, ...instanceProps } = props
  const radius = Math.min(...size) / 2

  return (
    <GraphInstances
      {...instanceProps}
      geometry={
        <sphereGeometry args={[radius, 16, 8]}>
          <instancedBufferAttribute
            attach='attributes-color'
            args={[colors, 3]}
          />
        </sphereGeometry>
      }
      outlineMaterial={
        <meshBasicMaterial
          color='black'
          wireframe
        />
      }
    />
  )
}

/**
 * Render graph nodes as instanced tetrahedrons with wireframe outlines.
 * @param props - Tetrahedron graph rendering properties.
 */
export const GraphTetrahedrons = (props: GraphGeometryProps) => {
  const { colors, size, ...instanceProps } = props
  const radius = Math.min(...size) / 2

  return (
    <GraphInstances
      {...instanceProps}
      geometry={
        <tetrahedronGeometry args={[radius]}>
          <instancedBufferAttribute
            attach='attributes-color'
            args={[colors, 3]}
          />
        </tetrahedronGeometry>
      }
      outlineMaterial={
        <meshBasicMaterial
          color='black'
          wireframe
        />
      }
    />
  )
}

/** A component drawing a graph's nodes, such as {@link GraphBoxes}; a caller's own builds on {@link GraphInstances}. */
export type ForceGraphGeometryComponent = (props: GraphGeometryProps) => ReactNode

/**
 * Geometries a force graph can render its nodes with, by name; the caller's labels name each in its settings.
 */
export const FORCE_GRAPH_GEOMETRIES = {
  box: GraphBoxes,
  sphere: GraphSpheres,
  tetrahedron: GraphTetrahedrons,
} as const satisfies Record<string, ForceGraphGeometryComponent>

export type ForceGraphGeometryType = keyof typeof FORCE_GRAPH_GEOMETRIES

/**
 * Render the shared graph instance, selection target, outlines, and links. A geometry of the caller's own renders this
 * with its geometry and outline material, as {@link GraphBoxes} does.
 * @param props - Shared graph rendering properties.
 */
export const GraphInstances = (props: GraphInstancesProps) => {
  const { groupProps, targetRef, ref, len, instanceHandlers, outlinesRef, linksRef, linkColor, geometry, outlineMaterial } = props

  return (
    <group {...groupProps}>
      <object3D ref={targetRef} />

      <instancedMesh
        ref={ref}
        args={[undefined, undefined, len]}
        {...instanceHandlers}
      >
        {geometry}
        <meshLambertMaterial
          vertexColors
          toneMapped={false}
        />
      </instancedMesh>

      <instancedMesh
        ref={outlinesRef}
        args={[undefined, undefined, len]}
      >
        {outlineMaterial}
      </instancedMesh>

      <lineSegments
        ref={linksRef}
        frustumCulled={false}
      >
        <bufferGeometry />
        <lineBasicMaterial
          // transparent
          // opacity={0.35}
          color={linkColor}
          linewidth={1}
        />
      </lineSegments>
    </group>
  )
}

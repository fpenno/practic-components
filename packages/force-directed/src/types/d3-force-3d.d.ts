declare module 'd3-force-3d' {
  import type { ForceCenter, ForceCollide, ForceLink, ForceManyBody, Simulation } from 'd3-force'
  import type { SimulationCenter3D, SimulationDimensions3D, SimulationLinkDatum3D, SimulationNodeDatum3D } from '@/lib/d3-force-3d'

  export function forceSimulation<NodeDatum extends SimulationNodeDatum3D, LinkDatum extends SimulationLinkDatum3D<NodeDatum>>(
    nodes?: NodeDatum[],
    numDimensions?: SimulationDimensions3D,
  ): Simulation<NodeDatum, LinkDatum>

  export function forceCenter<NodeDatum extends SimulationNodeDatum3D>(...point: SimulationCenter3D): ForceCenter<NodeDatum>

  export function forceLink<NodeDatum extends SimulationNodeDatum3D, LinkDatum extends SimulationLinkDatum3D<NodeDatum>>(
    links?: LinkDatum[],
  ): ForceLink<NodeDatum, LinkDatum>

  export function forceManyBody<NodeDatum extends SimulationNodeDatum3D>(): ForceManyBody<NodeDatum>

  export function forceCollide<NodeDatum extends SimulationNodeDatum3D>(
    radius?: Parameters<ForceCollide<NodeDatum>['radius']>[0],
  ): ForceCollide<NodeDatum>
}

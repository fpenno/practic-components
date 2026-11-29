import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3-force'

/**
 * A simulation node of `d3-force-3d`: `d3-force`'s node with the third axis added. `d3-force-3d` publishes no types,
 * so the axes it shares with `d3-force` come from `@types/d3-force` and follow its upgrades; only the third axis is
 * declared here. Unlike `src/types/d3-force-3d.d.ts`, this module is part of the published types.
 */
export interface SimulationNodeDatum3D extends SimulationNodeDatum {
  /** Node's current z-position. */
  z?: number | undefined
  /** Node's current z-velocity. */
  vz?: number | undefined
  /** Node's fixed z-position, if any. */
  fz?: number | null | undefined
}

/** A simulation link of `d3-force-3d`, which is `d3-force`'s link between 3D nodes. */
export type SimulationLinkDatum3D<NodeDatum extends SimulationNodeDatum3D> = SimulationLinkDatum<NodeDatum>

/** The number of axes a `d3-force-3d` simulation spreads its nodes over. */
export type SimulationDimensions3D = 1 | 2 | 3

/** The point `d3-force-3d`'s centring force pulls the nodes to, by axis, each the origin's when left out. */
export type SimulationCenter3D = [x?: number, y?: number, z?: number]

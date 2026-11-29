import type { ForceCollide, ForceLink, ForceManyBody, Simulation } from 'd3-force'
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from 'd3-force-3d'
import type { SimulationCenter3D, SimulationDimensions3D } from '@/lib/d3-force-3d'
import { linkGetNodeId, type ForceGraphCoords3DRes, type ForceGraphLink3D, type ForceGraphNode3D } from './coords'
import { linkCreateId, nodeCreateId, isGraphId } from './ids'
import { forceGraphCreateSeededRandom, FORCE_GRAPH_DEFAULT_SEED, type ForceGraphRandomSource } from './random'

/** Target length of every link unless the caller sets one, in the graph's own units. */
export const FORCE_GRAPH_DEFAULT_LINK_DISTANCE = 30

/** How far a layout has cooled: its alpha (`current`) falls from `max` toward `min`, so `percent` rises to 100. */
export type ForceGraphLayoutProgress = {
  /** Alpha the layout stops at. */
  min: number
  /** Alpha the layout starts from. */
  max: number
  /** Alpha now. */
  current: number
  percent: number
}

/**
 * How to lay out a graph. Every option is optional: without `nodes`, a graph of `len` nodes is generated, as
 * {@link forceGraphCoords3D} always did. Force and simulation values take what the `d3-force` methods they are passed to
 * take, so a number sets the same value for every link or node, and a function sets one each.
 */
export type ForceGraphLayoutOptions<
  Node extends ForceGraphNode3D = ForceGraphNode3D,
  Link extends ForceGraphLink3D<Node> = ForceGraphLink3D<Node>,
> = {
  /**
   * The caller's nodes. Each keeps its own fields. An `id` that is not already `node#<uuid>` becomes the fixed id
   * `node#<uuidv5(id, idNamespace)>`, and the original moves to `key`. Nodes with coordinates start from them, and
   * `fx`, `fy` or `fz` pin them.
   */
  nodes?: Node[]
  /** The caller's links between `nodes`, whose ends name node ids; ids are fixed like the nodes', or new without one. */
  links?: Link[]
  /** Number of nodes to generate when no `nodes` are given, with `len / 3` links between them. */
  len?: number
  /** Number of axes the nodes spread over; with fewer than three, the missing coordinates stay unset. */
  dimensions?: SimulationDimensions3D
  /** Source of the simulation's random numbers, and of the generated links without `nodes`. */
  source?: ForceGraphRandomSource
  /** Uuid namespace fixed ids are derived in. */
  idNamespace?: string
  forces?: {
    /** Target length of links, {@link FORCE_GRAPH_DEFAULT_LINK_DISTANCE} by default. */
    linkDistance?: Parameters<ForceLink<Node, Link>['distance']>[0]
    /** How strongly links pull toward their length; `d3-force` weakens links of well-connected nodes by default. */
    linkStrength?: Parameters<ForceLink<Node, Link>['strength']>[0]
    /** How strongly nodes repel (negative) or attract (positive) each other; `d3-force`'s -30 by default. */
    charge?: Parameters<ForceManyBody<Node>['strength']>[0]
    /** Point the graph is centred on, the origin by default, or `false` to leave it where the forces put it. */
    center?: SimulationCenter3D | false
    /** Radius each node keeps clear around it, so nodes drawn with a size never overlap; none by default. */
    collide?: Parameters<ForceCollide<Node>['radius']>[0]
  }
  simulation?: {
    /** Alpha at which the layout counts as settled and stops. */
    alphaMin?: Parameters<Simulation<Node, Link>['alphaMin']>[0]
    /** How fast alpha cools each tick; higher settles sooner and less precisely. */
    alphaDecay?: Parameters<Simulation<Node, Link>['alphaDecay']>[0]
    /** Friction applied to node velocities each tick. */
    velocityDecay?: Parameters<Simulation<Node, Link>['velocityDecay']>[0]
    /** Most ticks to run, so a layout can stop early, unsettled. */
    maxTicks?: number
  }
  /** Receives the cooling progress before each tick. */
  onProgress?: (progress: ForceGraphLayoutProgress) => void
  /** Stops the layout between ticks; the call then throws the signal's reason. */
  signal?: AbortSignal
}

/**
 * Turn a layout's cooling into a whole percentage, rising from 0 as alpha leaves `max` to 100 as it reaches `min`.
 *
 * @param progress - Cooling progress.
 */
export function forceGraphGetLayoutPercent({ min, max, current }: Omit<ForceGraphLayoutProgress, 'percent'>) {
  const range = max - min
  return range === 0 ? 100 : Math.floor(((max - current) / range) * 100)
}

/**
 * Draw two different indices from `min` to `max`, each pair equally likely, with two draws whatever the range.
 *
 * @param random - Source of the draws.
 * @param min - Lowest index.
 * @param max - Highest index.
 */
function drawIndexPair(random: () => number, min: number, max: number): [number, number] {
  const size = max - min + 1
  const first = Math.floor(random() * size)
  // an offset of 1 to size - 1 skips the first index without redrawing
  const offset = 1 + Math.floor(random() * (size - 1))
  return [min + first, min + ((first + offset) % size)]
}

/**
 * Generate the graph a layout without `nodes` lays out: `len` nodes with new ids, and `len / 3` links between them.
 * With the fixed source, links are drawn from a seeded generator, so the same `len` always gives the same structure.
 * With the random source, each link joins two nodes drawn from within a random span of the nodes, new every call.
 *
 * @param options - What to generate.
 * @param options.len - Number of nodes.
 * @param options.source - Source of the links' random numbers.
 */
function generateGraph({ len, source = 'fixed' }: { len: number; source?: ForceGraphRandomSource }): ForceGraphCoords3DRes {
  const linkRandom = source === 'random' ? Math.random : forceGraphCreateSeededRandom(FORCE_GRAPH_DEFAULT_SEED + 1)
  const ids = Array.from({ length: len }, () => nodeCreateId())
  const links: ForceGraphLink3D[] = Array.from({ length: Math.ceil(len / 3) }, () => {
    const pair = drawIndexPair(linkRandom, 0, len - 1)
    const [sourceIndex, targetIndex] = source === 'random' ? drawIndexPair(linkRandom, Math.min(...pair), Math.max(...pair)) : pair
    return { id: linkCreateId(), source: ids[sourceIndex] ?? '', target: ids[targetIndex] ?? '' }
  })

  return { nodes: ids.map((id) => ({ id })), links }
}

/**
 * Copy the caller's graph for the simulation, which mutates what it is given, with fixed ids derived from the caller's
 * own and link ends naming them.
 *
 * @param nodes - Caller's nodes.
 * @param links - Caller's links between them.
 * @param namespace - Uuid namespace of derived ids.
 */
function prepareGraph(nodes: ForceGraphNode3D[], links: ForceGraphLink3D[], namespace: string | undefined): ForceGraphCoords3DRes {
  const ids = new Map<string, string>()
  const preparedNodes = nodes.map((node, index) => {
    if (typeof node.id !== 'string' || !node.id) throw new Error(`Node ${index + 1} needs a non-empty string "id".`)
    if (ids.has(node.id)) throw new Error(`Node id "${node.id}" is used more than once.`)
    const id = isGraphId(node.id, 'node') ? node.id : nodeCreateId(node.id, namespace)
    ids.set(node.id, id)
    return id === node.id ? structuredClone(node) : { ...structuredClone(node), id, key: node.id }
  })

  const preparedLinks = links.map((link, index) => {
    const source = ids.get(linkGetNodeId(link.source))
    const target = ids.get(linkGetNodeId(link.target))
    if (!source || !target) throw new Error(`Link ${index + 1} must connect two existing node ids.`)
    const key = typeof link.id === 'string' ? link.id : undefined
    if (key === undefined) return { ...structuredClone(link), id: linkCreateId(), source, target }
    const id = isGraphId(key, 'link') ? key : linkCreateId(key, namespace)
    return id === key ? { ...structuredClone(link), source, target } : { ...structuredClone(link), id, key, source, target }
  })

  return { nodes: preparedNodes, links: preparedLinks }
}

/**
 * Lay out a graph with a force-directed simulation, run until it settles. Lays out the caller's nodes and links, or a
 * generated graph without them. The caller's arrays are left untouched: the result is a copy, whose link ends are the
 * laid-out nodes themselves, as the simulation leaves them.
 *
 * @param options - What to lay out and how; see {@link ForceGraphLayoutOptions}.
 */
export function forceGraphLayout<Node extends ForceGraphNode3D, Link extends ForceGraphLink3D<Node>>(
  options: ForceGraphLayoutOptions<Node, Link> & { nodes: Node[] },
): ForceGraphCoords3DRes<Node, Link>
export function forceGraphLayout(options?: ForceGraphLayoutOptions): ForceGraphCoords3DRes
export function forceGraphLayout({
  nodes: inputNodes,
  links: inputLinks,
  len = 1000,
  dimensions = 3,
  source,
  idNamespace,
  forces = {},
  simulation: settings = {},
  onProgress,
  signal,
}: ForceGraphLayoutOptions = {}): ForceGraphCoords3DRes {
  if (!inputNodes && inputLinks) throw new Error('"links" need the "nodes" they connect.')
  const { nodes, links } = inputNodes ? prepareGraph(inputNodes, inputLinks ?? [], idNamespace) : generateGraph({ len, source })

  const charge = forceManyBody<ForceGraphNode3D>()
  if (forces.charge !== undefined) charge.strength(forces.charge)
  const link = forceLink<ForceGraphNode3D, ForceGraphLink3D>(links)
    .id((node) => node.id)
    .distance(forces.linkDistance ?? FORCE_GRAPH_DEFAULT_LINK_DISTANCE)
  if (forces.linkStrength !== undefined) link.strength(forces.linkStrength)

  const simulation = forceSimulation<ForceGraphNode3D, ForceGraphLink3D>(nodes, dimensions)
    .randomSource(source === 'random' ? Math.random : forceGraphCreateSeededRandom(FORCE_GRAPH_DEFAULT_SEED))
    .force('charge', charge)
    .force('center', forces.center === false ? null : forceCenter(...(forces.center ?? [0, 0, 0])))
    .force('link', link)
    .force('collide', forces.collide === undefined ? null : forceCollide<ForceGraphNode3D>(forces.collide))
    .stop()
  if (settings.alphaMin !== undefined) simulation.alphaMin(settings.alphaMin)
  if (settings.alphaDecay !== undefined) simulation.alphaDecay(settings.alphaDecay)
  if (settings.velocityDecay !== undefined) simulation.velocityDecay(settings.velocityDecay)

  const maxTicks = settings.maxTicks ?? Infinity
  for (let tick = 0; simulation.alpha() >= simulation.alphaMin() && tick < maxTicks; tick++) {
    signal?.throwIfAborted()
    const progress = { min: simulation.alphaMin(), max: 1, current: simulation.alpha() }
    onProgress?.({ ...progress, percent: forceGraphGetLayoutPercent(progress) })
    simulation.tick()
  }

  return { nodes, links }
}

/**
 * Generate coordinates for a force-directed graph in three dimensions: of `len` generated nodes, or of the caller's
 * own `nodes` and `links`. A thin form of {@link forceGraphLayout}, kept for its `distance` and `setProgress` names.
 *
 * @param params - Generation parameters.
 */
export function forceGraphCoords3D({
  len = 1000,
  distance = FORCE_GRAPH_DEFAULT_LINK_DISTANCE,
  source,
  nodes,
  links,
  setProgress,
}: Pick<ForceGraphLayoutOptions, 'source' | 'nodes' | 'links'> & {
  /** Number of nodes to generate when no `nodes` are given. */
  len: number
  /** Target length of every link, which spreads linked nodes further apart as it grows. */
  distance?: number
  /** Receives the simulation's cooling progress before each tick. */
  setProgress?: (params: Omit<ForceGraphLayoutProgress, 'percent'>) => void
}): ForceGraphCoords3DRes {
  return forceGraphLayout({ len, source, nodes, links, forces: { linkDistance: distance }, onProgress: setProgress })
}

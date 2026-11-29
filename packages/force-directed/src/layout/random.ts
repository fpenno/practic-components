/** Seed the layout's random source starts from unless another is given. */
export const FORCE_GRAPH_DEFAULT_SEED = 12358

/** Where a layout draws its random numbers from: a seeded generator (`'fixed'`) or `Math.random` (`'random'`). */
export type ForceGraphRandomSource = 'random' | 'fixed'

/**
 * Create a seeded pseudo-random number generator (a linear congruential generator), so anything drawn from it can be
 * repeated: the same seed always gives the same sequence.
 *
 * @param seed - The initial unsigned 32-bit seed.
 * @returns A function returning the next number, from 0 up to, but excluding, 1.
 */
export function forceGraphCreateSeededRandom(seed: number): () => number {
  return function () {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

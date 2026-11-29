import { describe, expect, test } from 'bun:test'
import { storageMemory } from '../storage/memory'
import type { Limiter } from './limiter'
import { limiterMemory } from './memory'
import { limiterStorage } from './storage'

const rule = { limit: 2, windowSeconds: 60 }

describe.each([
  ['limiterMemory', () => limiterMemory()],
  ['limiterStorage', () => limiterStorage(storageMemory())],
] as const)('%s', (_name, create: () => Limiter) => {
  test('allows hits up to the limit, then refuses until the window ends', async () => {
    const limiter = create()
    expect(await limiter.hit('a', rule)).toEqual({ allowed: true })
    expect(await limiter.hit('a', rule)).toEqual({ allowed: true })

    const refused = await limiter.hit('a', rule)
    expect(refused.allowed).toBe(false)
    expect(refused.allowed ? 0 : refused.retryAfter).toBeWithin(59, 61)
    expect(await limiter.hit('b', rule)).toEqual({ allowed: true })
  })

  test('peek tells without counting', async () => {
    const limiter = create()
    expect(await limiter.peek('a', rule)).toEqual({ allowed: true })
    await limiter.hit('a', rule)
    expect(await limiter.peek('a', rule)).toEqual({ allowed: true })
    await limiter.hit('a', rule)
    expect((await limiter.peek('a', rule)).allowed).toBe(false)
  })

  test('a new window starts once the last one ends', async () => {
    const limiter = create()
    const short = { limit: 1, windowSeconds: 0.05 }
    await limiter.hit('a', short)
    expect((await limiter.hit('a', short)).allowed).toBe(false)
    await Bun.sleep(60)
    expect(await limiter.hit('a', short)).toEqual({ allowed: true })
  })

  test('hits at the same moment each count', async () => {
    const limiter = create()
    const many = { limit: 100, windowSeconds: 60 }
    await Promise.all(Array.from({ length: 10 }, () => limiter.hit('a', many)))
    const tight = { limit: 10, windowSeconds: 60 }
    expect((await limiter.peek('a', tight)).allowed).toBe(false)
  })
})

import { z } from 'zod'
import { StorageError, type StorageEngine } from '../storage/engine'
import { limiterVerdict, type Limiter, type LimiterRule, type LimiterVerdict } from './limiter'

export type LimiterStorageOptions = {
  /** Collection the counts are kept in; `limits` unless given. */
  collection?: string
}

const schemaWindow = z.object({ count: z.number().int().nonnegative(), expiresAt: z.iso.datetime() })

/**
 * Count hits in a storage engine, so every server and every Lambda that shares the store shares the counts. A count is
 * raised with a conditional update, so two hits at once never count as one; a window is a record whose `expiresAt` ends
 * it, which engines prune.
 *
 * @param engine - Store the counts live in, such as the app's data store.
 * @param options - Collection the counts are kept in.
 */
export function limiterStorage(engine: StorageEngine, { collection = 'limits' }: LimiterStorageOptions = {}): Limiter {
  /**
   * The key's stored window, ended or not.
   *
   * @param key - Counted key.
   */
  const stored = async (key: string) => {
    const record = await engine.get(collection, key)
    return record ? schemaWindow.safeParse(record).data : undefined
  }
  const live = (window: z.infer<typeof schemaWindow> | undefined) => (window && Date.parse(window.expiresAt) > Date.now() ? window : undefined)

  /**
   * Count a hit, retrying when another hit changed the window first. Each retry follows a hit that did count, so a key
   * still contended after every retry is being hit faster than its store can count, and is refused for a second.
   *
   * @param key - Counted key.
   * @param rule - The limit and window.
   * @param attempts - Tries left.
   */
  const hit = async (key: string, rule: LimiterRule, attempts = 25): Promise<LimiterVerdict> => {
    const window = await stored(key)
    const current = live(window)
    try {
      if (!current) {
        const expiresAt = new Date(Date.now() + rule.windowSeconds * 1000).toISOString()
        // a new window, or an ended one restarted only if no other hit restarted it first; either refuses a window
        // another hit opened meanwhile, and the hit retries against it
        if (window) await engine.update(collection, key, { count: 1, expiresAt }, { count: window.count, expiresAt: window.expiresAt })
        else await engine.create(collection, key, { count: 1, expiresAt })
        return limiterVerdict(0, Date.parse(expiresAt), rule)
      }
      const verdict = limiterVerdict(current.count, Date.parse(current.expiresAt), rule)
      if (verdict.allowed) await engine.update(collection, key, { count: current.count + 1 }, { count: current.count, expiresAt: current.expiresAt })
      return verdict
    } catch (error) {
      if (!(error instanceof StorageError)) throw error
      return attempts > 1 ? hit(key, rule, attempts - 1) : { allowed: false, retryAfter: 1 }
    }
  }

  return {
    hit: (key, rule) => hit(key, rule),
    peek: async (key, rule) => {
      const window = live(await stored(key))
      return window ? limiterVerdict(window.count, Date.parse(window.expiresAt), rule) : { allowed: true }
    },
  }
}

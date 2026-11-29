/** How many hits a key may take within a window, such as 3 codes per address every 10 minutes. */
export type LimiterRule = {
  limit: number
  windowSeconds: number
}

/** Whether a hit was allowed, or the seconds until the key's window ends. */
export type LimiterVerdict = { allowed: true } | { allowed: false; retryAfter: number }

/**
 * Counts hits per key in fixed windows, so the server can refuse a key that asks too often. Any shared counter can stand
 * behind it, such as the app's store (the default), Redis, or a single process's memory.
 */
export interface Limiter {
  /** Count a hit on a key, unless its window is already full, and say whether it was allowed. */
  hit: (key: string, rule: LimiterRule) => Promise<LimiterVerdict>
  /** Say whether a key's window is full, without counting a hit. */
  peek: (key: string, rule: LimiterRule) => Promise<LimiterVerdict>
}

/**
 * The verdict for a window: refused once its count reaches the limit, until it ends.
 *
 * @param count - Hits counted in the window.
 * @param endsAt - When the window ends, in milliseconds.
 * @param rule - The rule the window keeps.
 */
export const limiterVerdict = (count: number, endsAt: number, rule: LimiterRule): LimiterVerdict =>
  count < rule.limit ? { allowed: true } : { allowed: false, retryAfter: Math.max(1, Math.ceil((endsAt - Date.now()) / 1000)) }

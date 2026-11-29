import { limiterVerdict, type Limiter } from './limiter'

/**
 * Count hits in this process's memory: for a single server or for tests. Servers that scale out, or Lambdas, which keep
 * nothing between calls, share the store's counts with `limiterStorage` instead.
 */
export function limiterMemory(): Limiter {
  const windows = new Map<string, { count: number; endsAt: number }>()
  const current = (key: string) => {
    const window = windows.get(key)
    if (window && window.endsAt > Date.now()) return window
    windows.delete(key)
    return undefined
  }
  return {
    hit: (key, rule) => {
      const window = current(key) ?? { count: 0, endsAt: Date.now() + rule.windowSeconds * 1000 }
      const verdict = limiterVerdict(window.count, window.endsAt, rule)
      if (verdict.allowed) windows.set(key, { ...window, count: window.count + 1 })
      return Promise.resolve(verdict)
    },
    peek: (key, rule) => {
      const window = current(key)
      return Promise.resolve(window ? limiterVerdict(window.count, window.endsAt, rule) : { allowed: true })
    },
  }
}

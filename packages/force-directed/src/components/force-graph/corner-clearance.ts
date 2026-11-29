import { useLayoutEffect, useState, type CSSProperties } from 'react'

/**
 * Keeps a graph's top-left controls clear of its top-right ones. The two corners are separate safe areas, laid over
 * the same canvas and unaware of each other, so on a narrow screen the left controls would run under the right ones.
 * The right corner's controls are measured from the edge of their safe area (its padding included), and the left safe
 * area stops that far inside its own app chrome inset, so its controls shrink into the space that is left.
 *
 * @returns `endRef` for the top-right controls, and `startStyle` for the top-left safe area.
 */
export function useCornerClearance() {
  const [end, setEnd] = useState<HTMLElement | null>(null)
  const [clearance, setClearance] = useState(0)

  // before paint, so the left controls never show under the right ones first
  useLayoutEffect(() => {
    const area = end?.closest('[data-safe-area]')
    if (!end || !area) return
    const observer = new ResizeObserver(() => {
      const reach = Math.ceil(area.getBoundingClientRect().right - end.getBoundingClientRect().left)
      setClearance((current) => (current === reach ? current : reach))
    })
    observer.observe(end)
    observer.observe(area)
    return () => observer.disconnect()
  }, [end])

  const startStyle: CSSProperties = { right: `calc(var(--app-safe-right, 0px) + ${clearance}px)` }
  return { endRef: setEnd, startStyle }
}

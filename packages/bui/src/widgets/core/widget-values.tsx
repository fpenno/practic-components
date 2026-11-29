import { createContext, use, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Lets a compound widget's item parts tell its root which values they offer. */
type WidgetValuesRegistry = { register: (value: string) => () => void }

const WidgetValuesContext = createContext<WidgetValuesRegistry | null>(null)

/**
 * The values a compound widget's item parts offer, in the order they mount, so its root can read a stored value back
 * as one still offered (a tab that is gone falls back to the first, an option that is gone reads as none), as Base
 * UI's own Tabs does with its tabs. `null` until the parts have mounted, so the first render shows the stored value as
 * it is.
 *
 * In development, a root whose parts never register warns once: its item parts are plain styled ones (`Tabs.Tab`
 * inside `TabsWidget.Root`), so stored values go unchecked.
 *
 * @param names - The widget's root and item part, as the warning names them.
 * @param names.root - Such as `TabsWidget.Root`.
 * @param names.part - Such as `TabsWidget.Tab`.
 * @returns The values, and the provider the root wraps its parts in.
 */
export function useWidgetValues({ root, part }: { root: string; part: string }) {
  const [values, setValues] = useState<readonly string[] | null>(null)
  // counted at once, since the parts register in layout effects that run before the root's check below
  const registeredRef = useRef(0)
  // made once, since every item part registers in an effect that depends on it
  const [registry] = useState<WidgetValuesRegistry>(() => ({
    register: (value) => {
      registeredRef.current++
      setValues((current) => (current?.includes(value) ? current : [...(current ?? []), value]))
      return () => {
        registeredRef.current--
        setValues((current) => current?.filter((offered) => offered !== value) ?? null)
      }
    },
  }))

  useEffect(() => {
    // as Base UI and React gate their warnings: bundlers replace the check, so production builds drop it
    if (process.env.NODE_ENV !== 'production' && registeredRef.current === 0)
      console.warn(`${root} found no ${part} inside: use ${part} for each item, so stored values are checked against those offered.`)
  }, [root, part])

  /**
   * Gives the root's parts the registry.
   *
   * @param children - The parts.
   */
  const provide = (children: ReactNode) => <WidgetValuesContext value={registry}>{children}</WidgetValuesContext>
  return { values, provide }
}

/**
 * Tells the enclosing compound widget's root that this item part offers a value. Values that are not strings, which
 * no persisted widget stores, are not offered.
 *
 * @param value - The part's value.
 */
export function useWidgetValueOffered(value: string | null | undefined) {
  const registry = use(WidgetValuesContext)
  useLayoutEffect(() => (registry && typeof value === 'string' ? registry.register(value) : undefined), [registry, value])
}

/**
 * A stored value read back as one still offered, or none; as stored until the parts have mounted.
 *
 * @param offered - The values the parts offer, `null` before they mount.
 * @param value - The stored value.
 */
export const widgetValueOffered = (offered: readonly string[] | null, value: string | null) =>
  offered === null || value === null || offered.includes(value) ? value : null

/**
 * Stored values read back as those still offered, in the order they are offered; as stored until the parts have
 * mounted.
 *
 * @param offered - The values the parts offer, `null` before they mount.
 * @param values - The stored values.
 */
export const widgetValuesOffered = (offered: readonly string[] | null, values: readonly string[]) =>
  offered === null ? [...values] : offered.filter((value) => values.includes(value))

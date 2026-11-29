import { cn } from './utils'

/**
 * The `overrides` prop of a widget part that renders elements of its own: a `props<Element>` entry for each, such as
 * `propsTitle` or `propsBody`, typed from that element's own props so an upgrade that changes them fails the build.
 * The content stays the part's, so no entry takes `children`.
 *
 * @example
 * type HelpDialogPopupOverrides = WidgetOverrides<{ Title: Dialog.Title.Props; Body: ComponentProps<'div'> }>
 * // { propsTitle?: Omit<Dialog.Title.Props, 'children'>; propsBody?: Omit<ComponentProps<'div'>, 'children'> }
 */
export type WidgetOverrides<T extends Record<string, object>> = {
  [K in keyof T & string as `props${K}`]?: Omit<T[K], 'children'>
}

/**
 * The `className` of an element's props, when it takes one.
 *
 * @param props - The element's props.
 */
const classOf = (props: object) => ('className' in props && typeof props.className === 'string' ? props.className : undefined)

/**
 * The `style` of an element's props, when it takes one.
 *
 * @param props - The element's props.
 */
const styleOf = (props: object) => ('style' in props && typeof props.style === 'object' && props.style !== null ? props.style : undefined)

/**
 * An element's props with a caller's override applied: the override's props win, while its `className` adds to the
 * element's own (later Tailwind utilities winning, through `cn`) and its `style` adds to the element's own, so a
 * caller tunes an element without losing what makes it work. Elements without either take the override as it is.
 *
 * @param own - The props the part gives the element.
 * @param override - The caller's entry from `overrides`, if any.
 * @returns The props to spread on the element.
 */
export function widgetOverride<P extends object>(own: P, override?: Omit<Partial<P>, 'children'>): P {
  if (!override) return own
  const className = cn(classOf(own), classOf(override))
  const style = styleOf(own) || styleOf(override) ? { ...styleOf(own), ...styleOf(override) } : undefined
  return { ...own, ...override, ...(className && { className }), ...(style && { style }) }
}

/**
 * {@link widgetOverride} for an element whose content the part fills itself, such as a title given its text as
 * children: typed from the element's own props, with `children` left out of both, so call sites name the props type
 * once (`widgetOverrideNoChildren<Dialog.Title.Props>(…)`) rather than `widgetOverride<Omit<…, 'children'>>(…)`.
 *
 * @param own - The props the part gives the element, without its content.
 * @param override - The caller's entry from `overrides`, if any.
 * @returns The props to spread on the element, beside the content the part gives it.
 */
export function widgetOverrideNoChildren<P extends object>(own: Omit<P, 'children'>, override?: Omit<Partial<P>, 'children'>): Omit<P, 'children'> {
  return widgetOverride<Omit<P, 'children'>>(own, override)
}

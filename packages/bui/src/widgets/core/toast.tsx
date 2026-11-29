import { Toast } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { ReactNode } from 'react'

/** One toast of the manager, as `Toast.useToastManager().add(…)` created it. */
export type ToastWidgetToast = Toast.Root.Props['toast']

export type ToastWidgetListProps = Omit<Toast.Root.Props, 'toast' | 'children'> & {
  /** The parts of one toast, such as `Toast.Title`, `Toast.Description`, `Toast.Action` and `Toast.Close`. */
  children: (toast: ToastWidgetToast) => ReactNode
}

/**
 * Renders a `Toast.Root` for each toast of the nearest `Toast.Provider`, which Base UI leaves to the caller: the
 * toast's parts come from `children`, so a toast can hold an action or another layout. The root's own props, such as
 * `swipeDirection`, apply to every toast.
 *
 * @param props - List props.
 */
function List({ children, ...rootProps }: ToastWidgetListProps) {
  const { toasts } = Toast.useToastManager()
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      {...rootProps}
      toast={toast}
    >
      {children(toast)}
    </Toast.Root>
  ))
}

/** Props for the elements the `ToastWidget` preset places, applied after its own (bui's `WidgetOverrides`). */
export type ToastWidgetOverrides = WidgetOverrides<{
  Viewport: Toast.Viewport.Props
  Root: Omit<Toast.Root.Props, 'toast'>
  Title: Toast.Title.Props
  Description: Toast.Description.Props
  Close: Toast.Close.Props
}>

// children: the app, or the part of it that shows toasts through `Toast.useToastManager().add(…)`
export type ToastWidgetProps = Toast.Provider.Props & {
  /** Wording of each toast; its close button says `Dismiss` unless given. */
  labels?: { dismiss?: Toast.Close.Props['children'] }
  /** Props for the viewport, and each toast's root, title, description and close button. */
  overrides?: ToastWidgetOverrides
}

/**
 * Provides toasts to its children and shows them with their title, description and close button: anything inside
 * calls `Toast.useToastManager().add({ title, description })`. The provider's own props, such as `timeout` and
 * `limit`, pass through; toasts of another layout compose `ToastWidget.List` inside the styled `Toast` parts.
 *
 * @param props - Toast props. `children`: The part of the app that shows toasts.
 */
function ToastWidgetPreset({ children, labels = {}, overrides = {}, ...providerProps }: ToastWidgetProps) {
  const { dismiss = 'Dismiss' } = labels
  const { propsViewport, propsRoot, propsTitle, propsDescription, propsClose } = overrides

  return (
    <Toast.Provider {...providerProps}>
      {children}
      <Toast.Portal>
        <Toast.Viewport {...widgetOverrideNoChildren<Toast.Viewport.Props>({}, propsViewport)}>
          <List {...widgetOverride<Omit<Toast.Root.Props, 'toast' | 'children'>>({}, propsRoot)}>
            {() => (
              <>
                <Toast.Title {...widgetOverride<Toast.Title.Props>({}, propsTitle)} />
                <Toast.Description {...widgetOverride<Toast.Description.Props>({}, propsDescription)} />
                <Toast.Close {...widgetOverrideNoChildren<Toast.Close.Props>({}, propsClose)}>{dismiss}</Toast.Close>
              </>
            )}
          </List>
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  )
}

/**
 * Toasts: the preset (`<ToastWidget>{app}</ToastWidget>`), and `List`, which renders each toast with the parts its
 * children give.
 *
 * @example
 * <Toast.Provider>
 *   {app}
 *   <Toast.Portal>
 *     <Toast.Viewport>
 *       <ToastWidget.List>
 *         {() => (
 *           <>
 *             <Toast.Title />
 *             <Toast.Action />
 *             <Toast.Close>Dismiss</Toast.Close>
 *           </>
 *         )}
 *       </ToastWidget.List>
 *     </Toast.Viewport>
 *   </Toast.Portal>
 * </Toast.Provider>
 */
export const ToastWidget = Object.assign(ToastWidgetPreset, { List })

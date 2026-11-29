import { useSafeAreaBoundary, useSafeAreaPortal } from '@/components/app/safe-area'
import { Popover, Toggle } from '@/components/base-ui/styled'
import { Persist, type PersistKeys, type PersistState } from '@/components/persist'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import { useRef, useState, type ComponentProps, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react'

/** Why a pinned panel stays open: it closes only through its trigger or its close button, which also unpin it. */
const PINNED_IGNORED_REASONS: readonly Popover.Root.ChangeEventReason[] = ['outside-press', 'escape-key', 'focus-out', 'imperative-action']
/** Why a panel that disables pointer dismissal stays open: a press elsewhere, and the focus it takes along. */
const POINTER_DISMISSAL_REASONS: readonly Popover.Root.ChangeEventReason[] = ['outside-press', 'focus-out']

type Offset = { x: number; y: number }

/** Props for the elements a `PanelFloating` draws, applied after its own (bui's `WidgetOverrides`). */
export type PanelFloatingOverrides = WidgetOverrides<{
  Positioner: Popover.Positioner.Props
  Popup: Popover.Popup.Props
  TitleBar: ComponentProps<'div'>
  Title: Popover.Title.Props
  Pin: Toggle.Props
  Close: Popover.Close.Props
}>

export type PanelFloatingProps = {
  /** Shown in the panel's title bar; it also names the panel and its close button. */
  title: string
  /** Props of the button that opens the panel, such as its `aria-label`, content, and style. */
  trigger: Popover.Trigger.Props
  /** Panel content. */
  children: ReactNode
  /** Receives `close`, for actions that leave the panel, such as asking a question in a dialog; a pinned panel stays. */
  actionsRef?: RefObject<Popover.Root.Actions | null>
  /** Where the pin is persisted; without `data-attr` it lasts only while the panel is mounted. */
  pinKeys?: PersistKeys
  /** Lets the panel be moved by dragging its title bar, such as to uncover what it edits. */
  draggable?: boolean
  /** Width of the panel. */
  width?: CSSProperties['width']
  /** Opens or closes the panel from outside its trigger, such as when what it edits is selected; a pin keeps it open. */
  open?: boolean
  /** Called with whether the panel is open whenever its trigger, close button, pin or a dismissal changes it. */
  onOpenChange?: (open: boolean) => void
  /** Keeps the panel open when the pointer presses outside it, such as while what it edits is dragged; Escape still closes it. */
  disablePointerDismissal?: boolean
  /**
   * Props for the positioner (where the panel opens beside its trigger: below, aligned to the trigger's end, unless
   * given), the popup, the title bar, the title, the pin and the close button.
   */
  overrides?: PanelFloatingOverrides
}

/**
 * A floating window opened from a toggle button, pressed while it is open: a title bar with a pin and a close button over its content. It does not
 * block the page, so what it edits stays usable; unpinned it closes on Escape or a click elsewhere, pinned it stays
 * open until closed, and reopens with the page when its pin is persisted. Several can be open at once.
 *
 * Inside a `SafeArea` it portals into the area and stays within its bounds, so it clears the app chrome and hides with
 * its page.
 *
 * @param props - Floating panel properties.
 */
export function PanelFloating({ pinKeys, ...props }: PanelFloatingProps) {
  return (
    <Persist.Root<boolean>
      {...pinKeys}
      initialValue={false}
    >
      {(pinState) => (
        <FloatingPanelPopover
          {...props}
          pinState={pinState}
        />
      )}
    </Persist.Root>
  )
}

/**
 * Render the trigger and the window of a {@link PanelFloating}, keeping the window open while it is pinned.
 *
 * @param props - Floating panel properties.
 */
function FloatingPanelPopover({
  title,
  trigger,
  children,
  actionsRef,
  draggable = false,
  width = '20rem',
  open: controlledOpen,
  onOpenChange,
  disablePointerDismissal = false,
  overrides = {},
  pinState,
}: Omit<PanelFloatingProps, 'pinKeys'> & {
  /** Persisted pin. */
  pinState: PersistState<boolean>
}) {
  const boundary = useSafeAreaBoundary()
  const portal = useSafeAreaPortal()
  const { value: pinned, setValue: setPinned } = pinState
  const { propsPositioner, propsPopup, propsTitleBar, propsTitle, propsPin, propsClose } = overrides
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const open = controlledOpen ?? uncontrolledOpen
  // how far the title bar moved the window from where it opened
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 })
  const dragRef = useRef<Offset | null>(null)

  /**
   * Opens or closes the window, telling an owner that controls it.
   *
   * @param next - Whether the window is open.
   */
  const setOpen = (next: boolean) => {
    setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  /**
   * Starts dragging from the title bar, remembering where the pointer holds the window; its buttons still click.
   *
   * @param event - Pointer down on the title bar.
   */
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest('button')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { x: event.clientX - offset.x, y: event.clientY - offset.y }
  }

  /**
   * Moves the window with the pointer while a drag from the title bar holds it.
   *
   * @param event - Pointer move over the title bar.
   */
  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragRef.current
    if (start) setOffset({ x: event.clientX - start.x, y: event.clientY - start.y })
  }

  /** Ends a drag from the title bar. */
  const endDrag = () => {
    dragRef.current = null
  }

  return (
    <Popover.Root
      open={pinned || open}
      actionsRef={actionsRef}
      onOpenChange={(next, details) => {
        if (next) {
          setOffset({ x: 0, y: 0 })
          return setOpen(true)
        }
        if (
          (pinned && PINNED_IGNORED_REASONS.includes(details.reason)) ||
          (disablePointerDismissal && POINTER_DISMISSAL_REASONS.includes(details.reason))
        ) {
          // the panel stays, so the key or click is passed on, letting a dialog opened from the panel close on Escape
          details.allowPropagation()
          return
        }
        setOpen(false)
        setPinned(false)
      }}
    >
      {/* a toggle, pressed while the panel is open, so themes mark the panel's button the way they mark any toggle */}
      <Popover.Trigger
        render={<Toggle pressed={pinned || open} />}
        {...trigger}
      />
      {/* rendered inside the page's safe area rather than the body, so a pinned panel hides and goes inert with its page */}
      <Popover.Portal container={portal ?? undefined}>
        <Popover.Positioner
          {...widgetOverrideNoChildren<Popover.Positioner.Props>(
            {
              side: 'bottom',
              align: 'end',
              sideOffset: 8,
              collisionBoundary: boundary ?? undefined,
              // always on its side of the trigger, shortened to the space left and scrolling, rather than flipping
              collisionAvoidance: { side: 'none' },
            },
            propsPositioner,
          )}
        >
          <Popover.Popup
            {...widgetOverrideNoChildren<Popover.Popup.Props>(
              {
                style: {
                  width,
                  maxWidth: 'var(--available-width)',
                  maxHeight: 'var(--available-height)',
                  overflowY: 'auto',
                  translate: `${offset.x}px ${offset.y}px`,
                },
              },
              propsPopup,
            )}
          >
            {/* the drag handlers precede the override, whose props win; set beside it, they read the ref only on events */}
            <div
              onPointerDown={draggable ? startDrag : undefined}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              {...widgetOverrideNoChildren<ComponentProps<'div'>>(
                { style: { display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: draggable ? 'move' : undefined, touchAction: 'none' } },
                propsTitleBar,
              )}
            >
              <Popover.Title
                {...widgetOverrideNoChildren<Popover.Title.Props>(
                  { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  propsTitle,
                )}
              >
                {title}
              </Popover.Title>
              <Toggle
                {...widgetOverrideNoChildren<Toggle.Props>(
                  {
                    pressed: pinned,
                    onPressedChange: (next) => {
                      setPinned(next)
                      // a panel reopened by its pin is open only through the pin, so unpinning keeps it open explicitly
                      setOpen(true)
                    },
                  },
                  propsPin,
                )}
              >
                Pin
              </Toggle>
              <Popover.Close {...widgetOverrideNoChildren<Popover.Close.Props>({ 'aria-label': `Close ${title}` }, propsClose)}>×</Popover.Close>
            </div>
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

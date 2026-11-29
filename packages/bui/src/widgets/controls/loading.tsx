import type { ComponentProps, CSSProperties, ReactNode } from 'react'

/** The spinner's ring, inline, since themes style only the parts Base UI defines. */
const loadingSpinnerStyle: CSSProperties = {
  display: 'inline-block',
  flex: 'none',
  boxSizing: 'border-box',
  width: '1em',
  height: '1em',
  border: '2px solid currentColor',
  borderInlineEndColor: 'transparent',
  borderRadius: '50%',
}

/**
 * Turns the spinner while it is mounted, with the Web Animations API, since themes are plain CSS without keyframes;
 * slower for those who ask for reduced motion.
 *
 * @param element - The spinner, or `null` once it unmounts.
 * @returns Stops the rotation when the spinner unmounts.
 */
function loadingSpin(element: HTMLSpanElement | null) {
  if (!element) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const spin = element.animate([{ transform: 'rotate(0turn)' }, { transform: 'rotate(1turn)' }], {
    duration: reduced ? 2000 : 750,
    iterations: Number.POSITIVE_INFINITY,
  })
  return () => spin.cancel()
}

export type LoadingSpinnerProps = Omit<ComponentProps<'span'>, 'children' | 'ref'>

/**
 * A ring that turns in the current text colour, one `em` wide, hidden from assistive technology: whatever shows it says
 * what is running, as `LoadingStatus` and `ButtonIcon` do.
 *
 * @param props - Span props; `style` adds to the ring's, to place it.
 */
export function LoadingSpinner({ style, ...props }: LoadingSpinnerProps) {
  return (
    <span
      aria-hidden
      {...props}
      ref={loadingSpin}
      style={{ ...loadingSpinnerStyle, ...style }}
    />
  )
}

export type LoadingStatusProps = Omit<ComponentProps<'p'>, 'role'> & {
  /** What is loading, such as `Loading accounts…`; read out once by assistive technology. */
  children: ReactNode
}

/**
 * Says that content is on its way, with a spinner beside the words, as a polite status: a `Suspense` fallback, or the
 * place of a part that reads its data after it mounts.
 *
 * @param props - Paragraph props.
 */
export function LoadingStatus({ children, style, ...props }: LoadingStatusProps) {
  return (
    <p
      role='status'
      {...props}
      style={{ display: 'flex', alignItems: 'center', gap: '0.5em', margin: 0, ...style }}
    >
      <LoadingSpinner />
      <span>{children}</span>
    </p>
  )
}

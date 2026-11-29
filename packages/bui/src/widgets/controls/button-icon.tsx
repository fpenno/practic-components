import { Button } from '@/components/base-ui/styled'
import type { CSSProperties, ReactNode } from 'react'
import { LoadingSpinner } from './loading'

export type ButtonIconProps = Button.Props & {
  /** Shown before the label, such as an icon from an icon set; the button lines them up when given. */
  icon?: ReactNode
  /** Whether the action the button started is running: disables it and shows a spinner over its label. */
  pending?: boolean
}

/** The spinner's place over the label, which it covers while the action runs. */
const buttonIconSpinnerStyle: CSSProperties = { position: 'absolute', inset: 0, margin: 'auto' }

/**
 * A button with an optional icon that shows when the action it started is running: while `pending` it is disabled, so a
 * second press starts nothing, yet keeps focus; it is marked busy, and a spinner covers its label, whose text turns
 * transparent in place, so the button keeps its size, its layout and its accessible name.
 *
 * @param props - Button props, spread onto the button. `children`: The label.
 */
export function ButtonIcon({ icon, pending = false, children, ...props }: ButtonIconProps) {
  const content = (
    <>
      {icon}
      {children}
    </>
  )

  return (
    <Button
      {...props}
      disabled={pending || props.disabled}
      focusableWhenDisabled={pending || props.focusableWhenDisabled}
      aria-busy={pending || undefined}
      data-pending={pending ? '' : undefined}
      style={(state) => ({
        ...(icon !== undefined && { display: 'inline-flex', alignItems: 'center', gap: '0.5em' }),
        // over the theme's disabled look: a pending button is busy, not unavailable
        ...(pending && { position: 'relative', cursor: 'progress' }),
        ...(typeof props.style === 'function' ? props.style(state) : props.style),
      })}
    >
      {pending ? (
        <>
          {/* no box of its own, so the label keeps the button's layout; its text is hidden, and still names the button */}
          <span style={{ display: 'contents', color: 'transparent' }}>{content}</span>
          <LoadingSpinner style={buttonIconSpinnerStyle} />
        </>
      ) : (
        content
      )}
    </Button>
  )
}

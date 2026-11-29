import { cn } from '@practic/bui/lib'
import type { ComponentProps } from 'react'

/**
 * Show why the last passkey request failed.
 *
 * @param props - Alert props; paragraph props after them override its own. `className`: Classes added to its own.
 */
export function PasskeyAlert({
  error,
  className,
  ...props
}: {
  /** Message, or `null` when nothing failed. */
  error: string | null
} & Omit<ComponentProps<'p'>, 'children'>) {
  if (!error) return null
  return (
    <p
      role='alert'
      {...props}
      className={cn('m-0 text-sm text-red-600 dark:text-red-400', className)}
    >
      {error}
    </p>
  )
}

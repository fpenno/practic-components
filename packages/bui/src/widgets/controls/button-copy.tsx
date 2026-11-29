import { Button } from '@/components/base-ui/styled'
import { useState } from 'react'

/** What {@link ButtonCopy} says before copying, once copied, and when copying failed. */
export type ButtonCopyLabels = { idle: string; copied: string; failed: string }

export type ButtonCopyProps = Omit<Button.Props, 'onClick' | 'children'> & {
  /** Text to copy. */
  text: string
  /** What the button says before and after copying. */
  labels: ButtonCopyLabels
}

/**
 * Copy text to the clipboard and confirm the result on the button for a moment, since the clipboard itself gives no
 * visible feedback.
 *
 * @param props - Button props, spread onto the button.
 */
export function ButtonCopy({ text, labels, ...props }: ButtonCopyProps) {
  const [status, setStatus] = useState<keyof ButtonCopyLabels>('idle')

  return (
    <Button
      {...props}
      onClick={() => {
        navigator.clipboard.writeText(text).then(
          () => setStatus('copied'),
          () => setStatus('failed'),
        )
        setTimeout(() => setStatus('idle'), 1500)
      }}
    >
      {labels[status]}
    </Button>
  )
}

import { Button } from '@practic/bui'
import { useSyncExternalStore } from 'react'

/**
 * Re-reads storage on a short interval, and at once when another tab writes, since writes from this page fire no
 * event of their own.
 *
 * @param onChange - Called when the stored text may have changed.
 */
const subscribe = (onChange: () => void) => {
  const interval = window.setInterval(onChange, 300)
  window.addEventListener('storage', onChange)
  return () => {
    window.clearInterval(interval)
    window.removeEventListener('storage', onChange)
  }
}

/**
 * Formats stored JSON text for reading.
 *
 * @param text - Stored text, or `null` when nothing is stored yet.
 */
const formatStored = (text: string | null) => {
  if (text === null) return 'Nothing stored yet.'
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

/**
 * Shows the document stored under one `localStorage` key as it changes, with a way to clear it and start over.
 *
 * @param props - Stored document props.
 * @param props.storageKey - The `localStorage` key to show.
 */
export function StoredDocument({ storageKey }: { storageKey: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(storageKey),
    () => null,
  )

  return (
    <div className='grid min-w-0 gap-2 justify-self-stretch'>
      <pre className='m-0 max-h-96 overflow-auto rounded-md bg-black/5 p-3 text-xs dark:bg-white/10'>{formatStored(text)}</pre>
      <Button
        className='justify-self-start'
        disabled={text === null}
        onClick={() => {
          localStorage.removeItem(storageKey)
          // the store keeps its values in memory too, so the page starts over from storage
          location.reload()
        }}
      >
        Clear and reload
      </Button>
    </div>
  )
}

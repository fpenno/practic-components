import type { StorageEngine } from './engine'
import { storageJsonDocument } from './json-document'

/**
 * Keep a store in memory, for tests and quick trials: the JSON document engine over a variable, so it behaves exactly
 * as the file does, and loses everything when the process ends.
 *
 * @param initial - Document text to start from, such as a seed written by hand.
 */
export function storageMemory(initial?: string): StorageEngine {
  let text = initial
  return storageJsonDocument({
    read: () => Promise.resolve(text),
    write: (next) => {
      text = next
      return Promise.resolve()
    },
  })
}

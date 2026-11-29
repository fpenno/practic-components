import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { StorageEngine } from './engine'
import { storageJsonDocument } from './json-document'

export type StorageFilesystemOptions = {
  /** Path of the JSON file; its folder is created on the first write. A mounted network filesystem, such as EFS, works too. */
  path: string
}

/**
 * Tell a missing file apart from other read failures, which must not be mistaken for an empty store.
 *
 * @param error - What `readFile` threw.
 */
const isMissingFile = (error: Error) => 'code' in error && error.code === 'ENOENT'

/**
 * Keep a store in a JSON file, the default engine: nothing to install or run, and the file can be edited by hand. Each
 * write goes to a temporary file first and replaces the store by renaming it, so a crash mid-write never leaves half a
 * file.
 *
 * @param options - Where the file is.
 */
export function storageFilesystem({ path: filePath }: StorageFilesystemOptions): StorageEngine {
  return storageJsonDocument({
    read: async () => {
      try {
        return await readFile(filePath, 'utf8')
      } catch (error) {
        if (error instanceof Error && isMissingFile(error)) return undefined
        throw error
      }
    },
    write: async (text) => {
      await mkdir(path.dirname(filePath), { recursive: true })
      const temporaryPath = `${filePath}.${crypto.randomUUID()}.tmp`
      await writeFile(temporaryPath, text)
      await rename(temporaryPath, filePath)
    },
  })
}

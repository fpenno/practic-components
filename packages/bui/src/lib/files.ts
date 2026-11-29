import type { PersistCompatible, PersistValue } from '@practic/persist/core'

/** A JSON object read from a file, before its fields are validated. */
export type JsonObject = { [key: string]: PersistValue | undefined }

/** Outcome of validating untrusted data: the typed value, or a message explaining why it was rejected. */
export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string }

/**
 * Narrow JSON data to an object so its fields can be validated.
 *
 * @param value - JSON data to test.
 */
export function jsonIsObject(value: PersistValue | undefined): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Narrow JSON data to a finite number, rejecting values that would break geometry such as `NaN` or `Infinity`.
 *
 * @param value - JSON data to test.
 */
export function isFiniteNumber(value: PersistValue | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Save text as a file through the browser's download flow.
 *
 * @param fileName - Name suggested for the downloaded file.
 * @param text - File contents.
 * @param type - Media type of the contents, such as `text/css`.
 */
export function downloadText(fileName: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // revoking synchronously can cancel the download in some browsers
  setTimeout(() => URL.revokeObjectURL(url))
}

/**
 * Save JSON data as a file through the browser's download flow.
 *
 * @param fileName - Name suggested for the downloaded file.
 * @param value - Data written to the file.
 */
export function downloadJson<T extends PersistCompatible<T>>(fileName: string, value: T) {
  downloadText(fileName, JSON.stringify(value, null, 2), 'application/json')
}

/**
 * Read a user-selected file as JSON data, ready for a domain-specific validator.
 *
 * @param file - File chosen by the user.
 */
export async function readJsonFile(file: File): Promise<ValidationResult<PersistValue>> {
  try {
    // `JSON.parse` is typed `any` only because of its reviver option; without one it always returns JSON data
    return { ok: true, value: JSON.parse(await file.text()) as PersistValue }
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' }
  }
}

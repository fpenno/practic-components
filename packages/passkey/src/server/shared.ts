// what the server's action handlers share: refusals, stored records read safely, and what the browser may see
import { z } from 'zod'
import type { PasskeyErrorCode } from '../protocol/actions'
import type { PasskeyAccount, PasskeyCredential, PasskeySummary } from '../protocol/records'
import type { StorageRecord } from '../storage/engine'

/** A refused action, with the status, code and message the browser receives. */
export class PasskeyRefusal extends Error {
  /**
   * @param status - HTTP status of the result.
   * @param code - Why, for code that reacts to it.
   * @param message - Explanation shown to the user.
   * @param retryAfter - Seconds until a rate-limited request may be sent again.
   * @param failedAddress - Account a failed verification was for, which counts against its limit.
   */
  constructor(
    readonly status: number,
    readonly code: PasskeyErrorCode,
    message: string,
    readonly retryAfter?: number,
    readonly failedAddress?: string,
  ) {
    super(message)
  }
}

/**
 * Check a stored record against its schema. A record that fails was edited into a shape the server cannot use, which
 * is the server's error, not the request's.
 *
 * @param schema - What the record must be.
 * @param record - Record as the engine returned it.
 */
export function readRecord<Schema extends z.ZodType>(schema: Schema, record: StorageRecord): z.output<Schema> {
  const parsed = schema.safeParse(record)
  if (parsed.success) return parsed.data
  throw new Error(`A stored record is not valid: ${z.prettifyError(parsed.error)}`)
}

/** Headers an action adds to its answer, such as the session cookie it sets or clears. */
export type Reply = { headers: Record<string, string> }

/**
 * The bearer token of an `Authorization` header.
 *
 * @param header - The header, if the request had one.
 */
export const bearerToken = (header: string | undefined) => header?.match(/^Bearer\s+(\S+)$/i)?.[1]

/**
 * What the browser may know about a passkey and its account.
 *
 * @param account - Account the passkey belongs to.
 * @param credential - The passkey.
 */
export const summarize = (account: PasskeyAccount, credential: PasskeyCredential): PasskeySummary => ({
  id: credential.id,
  transports: credential.transports,
  address: account.address,
  kind: account.kind,
  displayName: account.displayName ?? account.address,
  label: credential.label,
  authenticatorName: credential.authenticatorName,
  synced: credential.synced,
  createdAt: credential.createdAt,
  lastUsedAt: credential.lastUsedAt,
})

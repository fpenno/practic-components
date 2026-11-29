import type { PasskeySummary } from '@/protocol/records'
import { persistStorageKey } from '@practic/persist/core'
import { persistCreateState } from '@practic/persist'

/** A passkey this browser created or signed in with, its times read back as dates. */
export type DevicePasskey = Omit<PasskeySummary, 'createdAt' | 'lastUsedAt'> & {
  createdAt: Date
  lastUsedAt?: Date
}

/** Storage key of what this package keeps in the browser: the passkeys used here, and the last address typed. */
export const deviceStorageKey = persistStorageKey('passkey', 'device')

/**
 * Passkeys used in this browser, by credential id. Browsers cannot list the passkeys a device holds, so this list is
 * what `PasskeyContinue` offers before the device's own picker.
 */
export const devicePasskeys = persistCreateState<Record<string, DevicePasskey>>({ key: deviceStorageKey, attr: 'passkeys', initialValue: {} })

/**
 * Add or refresh a passkey in this browser's list, after it was created or used here.
 *
 * @param passkey - Passkey as the server summarised it.
 */
export function deviceRemember({ createdAt, lastUsedAt, ...passkey }: PasskeySummary) {
  devicePasskeys.set((current) => ({
    ...current,
    [passkey.id]: { ...passkey, createdAt: new Date(createdAt), lastUsedAt: lastUsedAt === undefined ? undefined : new Date(lastUsedAt) },
  }))
}

/**
 * Remove a passkey from this browser's list; the passkey itself stays on the device and on the server.
 *
 * @param id - Credential id of the passkey.
 */
export function deviceForget(id: string) {
  devicePasskeys.set(({ [id]: _forgotten, ...rest }) => rest)
}

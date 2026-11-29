import { passkeyAddressNormalize, type PasskeyAddress } from '../protocol/address'
import type { PasskeyAccessEntry, PasskeyAccount, PasskeySettings } from '../protocol/records'

/**
 * Whether an access pattern covers an address: an exact address, an email domain (`@company.com`), or the subdomains
 * of one (`@*.company.com`, which leaves out `company.com` itself). Domains are compared whole, so `@company.com` never
 * covers `company.com.example`.
 *
 * @param pattern - Pattern of an access entry.
 * @param address - Normalised address.
 */
export function policyMatches(pattern: string, address: PasskeyAddress) {
  const normalised = pattern.trim().toLowerCase()
  if (normalised.startsWith('@')) {
    if (address.kind !== 'email') return false
    const domain = address.value.slice(address.value.lastIndexOf('@') + 1)
    return normalised.startsWith('@*.') ? domain.endsWith(normalised.slice(2)) : domain === normalised.slice(1)
  }
  return passkeyAddressNormalize(normalised)?.value === address.value
}

/**
 * The rule the access entries give an address: `denied` when any denied entry covers it, whatever else does.
 *
 * @param entries - The app's access entries.
 * @param address - Normalised address.
 */
export function policyRule(entries: readonly PasskeyAccessEntry[], address: PasskeyAddress) {
  const rules = new Set(entries.filter(({ pattern }) => policyMatches(pattern, address)).map(({ rule }) => rule))
  return rules.has('denied') ? 'denied' : rules.has('allowed') ? 'allowed' : undefined
}

/**
 * How a new address may create an account: by open sign-up, invited by an allowed entry, or not at all.
 *
 * @param settings - The app's settings.
 * @param rule - What the access entries say about the address.
 */
export function policySignup({ signup }: PasskeySettings, rule: ReturnType<typeof policyRule>) {
  if (rule === 'denied' || signup === 'closed') return undefined
  if (rule === 'allowed') return 'invited' as const
  return signup === 'open' ? ('signup' as const) : undefined
}

/**
 * Whether an existing account may sign in or add a passkey: it must be active, and no denied entry may cover it, so
 * an address removed from a site is locked out even while it holds passkeys.
 *
 * @param account - The account.
 * @param rule - What the access entries say about its address.
 */
export const policyAccount = (account: PasskeyAccount, rule: ReturnType<typeof policyRule>) => account.status === 'active' && rule !== 'denied'

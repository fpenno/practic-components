import { z } from 'zod'

/** What an address reaches: an inbox or a phone. */
export type PasskeyAddressKind = 'email' | 'phone'

/** An email or phone number in the one form accounts are kept under, with what it reaches. */
export type PasskeyAddress = { value: string; kind: PasskeyAddressKind }

// E.164: a plus sign, then the country code and number, 8 to 15 digits, never starting with 0
const phonePattern = /^\+[1-9]\d{7,14}$/
const emailSchema = z.email()

/**
 * Bring an email or phone number to the one form an account is kept under: an email trimmed and lower-cased, a phone
 * number without spaces, dashes, dots or brackets. Anything else is not an address.
 *
 * @param input - Address as typed.
 * @returns The address and its kind, or `undefined` when it is neither an email nor an international phone number.
 */
export function passkeyAddressNormalize(input: string): PasskeyAddress | undefined {
  const trimmed = input.trim()
  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase()
    return emailSchema.safeParse(email).success ? { value: email, kind: 'email' } : undefined
  }
  const phone = trimmed.replace(/[\s().-]/g, '')
  return phonePattern.test(phone) ? { value: phone, kind: 'phone' } : undefined
}

/** An email or an international phone number (`+` and country code), as typed; it parses to its normalised form. */
export const schemaPasskeyAddress = z.string().transform((input, context): PasskeyAddress => {
  const address = passkeyAddressNormalize(input)
  if (address) return address
  context.addIssue({ code: 'custom', message: 'Expected an email, or a phone number starting with + and the country code' })
  return z.NEVER
})

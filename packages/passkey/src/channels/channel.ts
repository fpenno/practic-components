import type { PasskeyAddress } from '../protocol/address'

/** A one-time code on its way to the address that proves itself with it. */
export type ChannelMessage = {
  /** App the code is for, so one channel can word or route messages per app. */
  app: string
  address: PasskeyAddress
  code: string
  expiresAt: Date
}

/**
 * Delivers one-time codes: by email, SMS, a chat message, or anything else that reaches the address. Write one by
 * implementing `send`; the server awaits it, and a code it throws for is reported as a server error.
 */
export type Channel = {
  send: (message: ChannelMessage) => Promise<void> | void
}

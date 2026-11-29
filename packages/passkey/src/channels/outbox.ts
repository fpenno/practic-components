import type { PasskeyOutboxMessage } from '../protocol/actions'
import type { Channel } from './channel'
import { channelConsole } from './console'

/** A channel that keeps the codes it sends, so a demo page can show them. */
export type ChannelOutbox = Channel & {
  /**
   * Codes sent to an address, newest first: at once from memory, or as a promise from a store several servers share,
   * such as the serverless instances of one deployment, each answering requests on its own.
   */
  messages: (address: string) => PasskeyOutboxMessage[] | Promise<PasskeyOutboxMessage[]>
}

export type ChannelOutboxOptions = {
  /** Codes kept per address; 5 by default. */
  limit?: number
  /** Whether each code is also printed to the console; true by default. */
  log?: boolean
}

/**
 * Keep codes in memory for the page to read, standing in for an inbox during development. Never use it where others can
 * reach the server: anyone who can read the outbox can sign up as any address.
 *
 * @param options - How many codes are kept, and whether they are printed too.
 */
export function channelOutbox({ limit = 5, log = true }: ChannelOutboxOptions = {}): Omit<ChannelOutbox, 'messages'> & {
  /** Codes sent to an address, newest first, read at once from memory. */
  messages: (address: string) => PasskeyOutboxMessage[]
} {
  const inboxes = new Map<string, PasskeyOutboxMessage[]>()
  const printer = channelConsole()

  return {
    send: async (message) => {
      const { address, code, expiresAt } = message
      const kept = { address: address.value, code, sentAt: new Date().toISOString(), expiresAt: expiresAt.toISOString() }
      inboxes.set(address.value, [kept, ...(inboxes.get(address.value) ?? [])].slice(0, limit))
      if (log) await printer.send(message)
    },
    messages: (address) => inboxes.get(address) ?? [],
  }
}

/**
 * Whether a channel keeps the codes it sends, so the server may let a page read them.
 *
 * @param channel - Channel an app delivers codes through.
 */
export const channelIsOutbox = (channel: Channel): channel is ChannelOutbox => 'messages' in channel && typeof channel.messages === 'function'

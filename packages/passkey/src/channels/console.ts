import type { Channel } from './channel'

/**
 * Print each code to the server's console, the default channel: enough to try the package, or to run a site whose
 * administrator reads the log and passes codes on.
 */
export function channelConsole(): Channel {
  return {
    send: ({ app, address, code, expiresAt }) => {
      console.log(`🔑 ${app}: code ${code} for ${address.value}, valid until ${expiresAt.toLocaleTimeString()}`)
    },
  }
}

import { limiterMemory } from '@practic/passkey/limiters/memory'
import { passkeyServer } from '@practic/passkey/server'

/**
 * The README's server setup: one process counting its own rate limits, an admin key from the environment, and the app
 * opened to one company by a script, through the same admin actions the endpoint serves.
 */
export const passkey = passkeyServer({
  limiter: limiterMemory(),
  adminKeys: Bun.env.PASSKEY_ADMIN_KEY ? [Bun.env.PASSKEY_ADMIN_KEY] : [],
})

await passkey.admin({ action: 'admin-settings-set', settings: { signup: 'invited', admins: ['@company.com'] } })
await passkey.admin({ action: 'admin-access-set', pattern: '@company.com', rule: 'allowed' })

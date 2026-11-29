import { channelOutbox, type ChannelOutbox } from '@practic/passkey/channels/outbox'
import { schemaPasskeyResponses } from '@practic/passkey/protocol'
import { passkeyServer, type PasskeyServerOptions } from '@practic/passkey/server'

/**
 * The passkey server of a demo host, the package's own dev server and any app showing its demo alike: its store, such
 * as one JSON file, and codes in an outbox the demo page shows, since a demo has no mail or SMS service. Never serve
 * this where accounts matter: anyone who can read the outbox can sign up as any address. While the app has no admins,
 * `@example.com` accounts become them, so the demo's admin area opens to them; an admin list someone set is left as it
 * is.
 *
 * @param props - Where the demo keeps its accounts and its codes.
 * @param props.root - The store, as `passkeyServer` takes it.
 * @param props.outbox - Where the codes wait for the page: `channelOutbox`'s memory by default, or a store shared by
 *   the serverless instances of a deployment, which keep no memory in common.
 */
export async function passkeyDemoServer({
  root,
  outbox = channelOutbox(),
}: {
  root: NonNullable<PasskeyServerOptions['root']>
  outbox?: ChannelOutbox
}) {
  const server = passkeyServer({ root, channels: { default: outbox } })
  const { body } = await server.admin({ action: 'admin-settings-get' })
  const current = schemaPasskeyResponses['admin-settings-get'].safeParse(body).data
  if (current?.settings.admins.length === 0) await server.admin({ action: 'admin-settings-set', settings: { admins: ['@example.com'] } })
  return server
}

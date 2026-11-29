import { AppDocsLink, AppHeader } from '@practic/bui/app'
import { persistRegisterLayer } from '@practic/bui/persist'
import { PasskeyAdmin, type PasskeyAdminRootProps } from '@practic/passkey/ui'
import { persistLayer } from '@practic/persist'
import { DevOutboxPanel } from './dev-outbox-panel'
import { SignIn } from './examples/sign-in'

import '@/index.css'
import '@practic/bui/themes/barebones.css'

// @practic/bui components on this page, such as the header's theme toggle, keep their state in @practic/persist's store
persistRegisterLayer(persistLayer)

/** What {@link Demo} takes: the client of its endpoint, given to every part it renders. */
export type DemoProps = Pick<PasskeyAdminRootProps, 'client'>

/**
 * Shows the package's demo under the header every demo shares: the README's quick start, the dev outbox its server
 * delivers codes to, and the admin area, which its server opens to `@example.com` accounts.
 *
 * @param props - The demo's options. `client`: the endpoint every part calls, for a host serving it elsewhere than
 * the package's default `/api/passkey`.
 */
export function Demo({ client }: DemoProps = {}) {
  return (
    <AppHeader
      title='Practic Passkey'
      actions={<AppDocsLink />}
    >
      <main className='mx-auto grid w-full max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6'>
        <section
          id='quick-start'
          className='grid gap-2'
        >
          <h2 className='m-0 font-mono text-sm font-semibold opacity-70'>Quick start</h2>
          <p className='m-0 text-sm opacity-80'>
            Create a passkey for your email, typing the code from the outbox below, then continue with it. An address can hold a passkey on each of
            your devices.
          </p>
          <div className='grid min-w-0 justify-items-start gap-3 rounded-lg border p-4'>
            <SignIn client={client} />
          </div>
        </section>

        <section
          id='dev-outbox'
          className='grid gap-2'
        >
          <h2 className='m-0 font-mono text-sm font-semibold opacity-70'>Dev outbox</h2>
          <p className='m-0 text-sm opacity-80'>This demo has no mail service: the codes its server would email appear here, and in its console.</p>
          <div className='grid min-w-0 justify-items-start gap-3 rounded-lg border p-4'>
            <DevOutboxPanel client={client} />
          </div>
        </section>

        <section
          id='admin'
          className='grid gap-2'
        >
          <h2 className='m-0 font-mono text-sm font-semibold opacity-70'>Admin</h2>
          <p className='m-0 text-sm opacity-80'>
            Signed in with an @example.com address, manage this app's settings, access entries and accounts. The demo's server makes that domain its
            admins until the setting is changed.
          </p>
          <div className='grid min-w-0 gap-3 rounded-lg border p-4'>
            <PasskeyAdmin.Root client={client}>
              <PasskeyAdmin.Settings />
              <PasskeyAdmin.Access />
              {/* tuned through its overrides: a long list of accounts scrolls within the area */}
              <PasskeyAdmin.Accounts overrides={{ propsList: { className: 'max-h-80 overflow-y-auto' } }} />
            </PasskeyAdmin.Root>
          </div>
        </section>
      </main>
    </AppHeader>
  )
}

export default Demo

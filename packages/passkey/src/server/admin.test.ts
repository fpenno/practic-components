import { describe, expect, test } from 'bun:test'
import { schemaPasskeyResponses as responses } from '../protocol/actions'
import { passkeyCollections } from '../protocol/records'
import { createBrowser, createDevice, createTestServer, post } from './test-support'

const adminKey = 'test-admin-key-0123456789abcdef'
const authorization = `Bearer ${adminKey}`

/** A server with an admin key, whose `admins` setting covers `@company.com`, and the tools to drive it. */
async function setup() {
  const test = createTestServer({ adminKeys: [adminKey] })
  // more codes per address than the default, since the tests sign one address up several times
  await test.store.create(passkeyCollections.settings, 'app', {
    admins: ['@company.com'],
    limits: { codesPerAddress: { limit: 20, windowSeconds: 600 } },
  })
  /**
   * Send an admin action with the admin key.
   *
   * @param body - Action to send.
   */
  const asKey = (body: object) => post(test.endpoint, body, { authorization })

  /**
   * Sign a browser in with a device: a new account for the address, with a code from the outbox, or the passkey the
   * device already holds.
   *
   * @param browser - The browser.
   * @param device - Device that creates or signs.
   * @param address - Address of the account.
   * @param existing - Whether the device already holds the account's passkey.
   */
  const signUpIn = async (
    browser: ReturnType<typeof createBrowser>,
    device: Awaited<ReturnType<typeof createDevice>>,
    address: string,
    existing = false,
  ) => {
    if (existing) {
      const { challenge } = responses['sign-in-options'].parse((await browser.send({ action: 'sign-in-options' })).body)
      return responses['sign-in'].parse((await browser.send({ action: 'sign-in', challenge, authentication: await device.sign(challenge) })).body)
    }
    await browser.send({ action: 'send-code', address })
    const options = responses['register-options'].parse(
      (await browser.send({ action: 'register-options', address, code: test.latestCode(address) })).body,
    )
    return responses.register.parse(
      (await browser.send({ action: 'register', challenge: options.challenge, registration: device.register(options) })).body,
    )
  }

  return { ...test, asKey, signUpIn }
}

describe('who may administer', () => {
  test('a signed-in account the admins setting covers, or an admin key; nobody else', async () => {
    const { send, endpoint, refused, ok, asKey, createPasskey, signUpIn } = await setup()
    expect(refused(await send({ action: 'admin-settings-get' }))).toBe('session-required')

    await createPasskey('eve@example.com', await createDevice())
    expect(refused(await send({ action: 'admin-settings-get' }))).toBe('not-allowed')

    const admin = createBrowser(endpoint)
    await signUpIn(admin, await createDevice(), 'ana@company.com')
    const answer = ok(responses['admin-settings-get'], await admin.send({ action: 'admin-settings-get' }))
    expect(answer.settings.admins).toEqual(['@company.com'])
    // without a host hook, the setting decides, and the admin area shows it
    expect(answer.adminsByHost).toBe(false)

    expect(ok(responses['admin-settings-get'], await asKey({ action: 'admin-settings-get' })).settings.signup).toBe('open')
    expect(refused(await post(endpoint, { action: 'admin-settings-get' }, { authorization: 'Bearer wrong-key' }))).toBe('session-required')
  })

  test('a host’s isAdmin decides who administers, and the admins setting is then ignored', async () => {
    const asked: string[] = []
    const { send, refused, ok, store, createPasskey } = createTestServer({
      isAdmin: (account, app) => {
        asked.push(`${account.address} in ${app}`)
        return account.address === 'eve@example.com'
      },
    })
    await store.create(passkeyCollections.settings, 'app', { admins: ['@company.com'] })

    await createPasskey('ana@company.com', await createDevice())
    expect(refused(await send({ action: 'admin-settings-get' }))).toBe('not-allowed')

    await createPasskey('eve@example.com', await createDevice())
    const answer = ok(responses['admin-settings-get'], await send({ action: 'admin-settings-get' }))
    expect(answer.settings.admins).toEqual(['@company.com'])
    // the setting is kept as it is, and said to be decided by the host, so the admin area hides it
    expect(answer.adminsByHost).toBe(true)
    expect(ok(responses['admin-settings-set'], await send({ action: 'admin-settings-set', settings: { signup: 'closed' } })).adminsByHost).toBe(true)
    expect(asked).toEqual(['ana@company.com in default', 'eve@example.com in default', 'eve@example.com in default'])
  })

  test('apps only with an admin key, since they span every app', async () => {
    const { endpoint, refused, ok, asKey, signUpIn } = await setup()
    const admin = createBrowser(endpoint)
    await signUpIn(admin, await createDevice(), 'ana@company.com')
    expect(refused(await admin.send({ action: 'admin-apps-list' }))).toBe('not-allowed')

    ok(responses['admin-app-set'], await asKey({ action: 'admin-app-set', id: 'shop', record: { origins: ['https://shop.example'] } }))
    expect(ok(responses['admin-apps-list'], await asKey({ action: 'admin-apps-list' })).apps).toEqual([
      { id: 'shop', origins: ['https://shop.example'], channels: {} },
    ])
    expect(ok(responses.info, await post(endpoint, { app: 'shop', action: 'info' })).signup).toBe('open')

    ok(responses['admin-app-remove'], await asKey({ action: 'admin-app-remove', id: 'shop' }))
    expect(refused(await post(endpoint, { app: 'shop', action: 'info' }))).toBe('unknown-app')
  })

  test('passkey.admin runs from the server’s own code, with no key or session', async () => {
    const { server, createPasskey } = await setup()
    await createPasskey('ana@example.com', await createDevice())
    const result = await server.admin({ action: 'admin-account-get', address: 'Ana@Example.com' })
    expect(result.status).toBe(200)
    expect(responses['admin-account-get'].parse(result.body).account.address).toBe('ana@example.com')
  })
})

describe('settings and access', () => {
  test('settings merge field by field, null restores a default, and invalid settings are refused', async () => {
    const { ok, refused, asKey } = await setup()
    const set = (settings: object) => asKey({ action: 'admin-settings-set', settings })

    const changed = ok(
      responses['admin-settings-set'],
      await set({ signup: 'invited', limits: { codesPerAddress: { limit: 5, windowSeconds: 60 } } }),
    )
    expect(changed.settings).toMatchObject({ signup: 'invited', admins: ['@company.com'], limits: { codesPerAddress: { limit: 5 } } })
    expect(changed.settings.limits.requestsPerIp).toEqual({ limit: 120, windowSeconds: 60 })

    expect(ok(responses['admin-settings-set'], await set({ signup: null })).settings.signup).toBe('open')
    expect(refused(await set({ signup: 'sometimes' }))).toBe('invalid-request')
    expect(ok(responses['admin-settings-get'], await asKey({ action: 'admin-settings-get' })).settings.limits.codesPerAddress.limit).toBe(5)
  })

  test('access entries are listed, set and removed, and apply at once', async () => {
    const { ok, asKey, send, outbox } = await setup()
    ok(responses['admin-settings-set'], await asKey({ action: 'admin-settings-set', settings: { signup: 'invited' } }))
    ok(responses['admin-access-set'], await asKey({ action: 'admin-access-set', pattern: '@Partner.com', rule: 'allowed' }))
    expect(ok(responses['admin-access-list'], await asKey({ action: 'admin-access-list' })).entries).toEqual([
      { pattern: '@partner.com', rule: 'allowed' },
    ])

    await send({ action: 'send-code', address: 'bo@partner.com' })
    expect(outbox.messages('bo@partner.com')).toHaveLength(1)

    ok(responses['admin-access-remove'], await asKey({ action: 'admin-access-remove', pattern: '@partner.com' }))
    await send({ action: 'send-code', address: 'cy@partner.com' })
    expect(outbox.messages('cy@partner.com')).toEqual([])
  })
})

describe('accounts', () => {
  test('are listed a page at a time in address order, optionally by status', async () => {
    const { ok, asKey, store, createPasskey } = await setup()
    for (const name of ['dan', 'ana', 'cy', 'bo']) await createPasskey(`${name}@example.com`, await createDevice())
    await store.update(passkeyCollections.accounts, 'cy@example.com', { status: 'disabled' })

    const page = async (fields: object) => ok(responses['admin-accounts-list'], await asKey({ action: 'admin-accounts-list', ...fields }))
    const first = await page({ limit: 3 })
    expect(first.accounts.map(({ address }) => address)).toEqual(['ana@example.com', 'bo@example.com', 'cy@example.com'])
    expect(first.next).toBe('cy@example.com')
    const second = await page({ limit: 3, after: first.next })
    expect(second.accounts.map(({ address }) => address)).toEqual(['dan@example.com'])
    expect(second.next).toBeUndefined()
    const disabled = await page({ status: 'disabled' })
    expect(disabled.accounts.map(({ address }) => address)).toEqual(['cy@example.com'])
  })

  test('one account shows its passkeys and sessions; disabling it ends them, and enabling lets it sign in again', async () => {
    const { ok, asKey, send, createPasskey, signIn } = await setup()
    const laptop = await createDevice()
    await createPasskey('ana@example.com', laptop, { label: 'Laptop' })

    const detail = ok(responses['admin-account-get'], await asKey({ action: 'admin-account-get', address: 'ana@example.com' }))
    expect(detail.passkeys.map(({ label }) => label)).toEqual(['Laptop'])
    expect(detail.sessions).toHaveLength(1)
    expect(detail.sessions[0]?.credentialId).toBe(detail.passkeys[0]?.id)

    const disabled = ok(
      responses['admin-account-update'],
      await asKey({ action: 'admin-account-update', address: 'ana@example.com', status: 'disabled' }),
    )
    expect(disabled.account.status).toBe('disabled')
    expect(ok(responses.session, await send({ action: 'session' })).session).toBeNull()
    expect((await signIn(laptop)).status).toBe(403)

    const renamed = await asKey({ action: 'admin-account-update', address: 'ana@example.com', status: 'active', displayName: 'Ana Lima' })
    expect(ok(responses['admin-account-update'], renamed).account).toMatchObject({ status: 'active', displayName: 'Ana Lima' })
    expect((await signIn(laptop)).status).toBe(200)
  })

  test('an account an admin creates gets a code and a passkey while sign-up is closed, and is created once', async () => {
    const { ok, refused, asKey, send, latestCode, createPasskey } = await setup()
    ok(responses['admin-settings-set'], await asKey({ action: 'admin-settings-set', settings: { signup: 'closed' } }))
    await send({ action: 'send-code', address: 'ana@example.com' })
    expect(latestCode('ana@example.com')).toBe('')

    const created = ok(
      responses['admin-account-create'],
      await asKey({ action: 'admin-account-create', address: 'Ana@Example.com', displayName: 'Ana Lima' }),
    )
    expect(created.account).toMatchObject({
      address: 'ana@example.com',
      kind: 'email',
      displayName: 'Ana Lima',
      status: 'active',
      createdVia: 'invited',
    })
    expect(refused(await asKey({ action: 'admin-account-create', address: 'ana@example.com' }))).toBe('conflict')

    const { outcome, passkey } = await createPasskey('ana@example.com', await createDevice())
    expect(outcome).toBe('passkey-added')
    const detail = ok(responses['admin-account-get'], await asKey({ action: 'admin-account-get', address: 'ana@example.com' }))
    expect(detail.account.userId).toBe(created.account.userId)
    expect(detail.passkeys.map(({ id }) => id)).toEqual([passkey.id])
  })

  test('deleting an account removes it for good, with its passkeys, sessions and code; the address may sign up again', async () => {
    const { ok, refused, asKey, store, send, createPasskey } = await setup()
    await createPasskey('ana@example.com', await createDevice())
    await createPasskey('ana@example.com', await createDevice())
    await send({ action: 'send-code', address: 'ana@example.com' })

    // both passkeys signed in from one browser, whose second session replaced its first
    expect(ok(responses['admin-account-delete'], await asKey({ action: 'admin-account-delete', address: 'ana@example.com' }))).toEqual({
      passkeys: 2,
      sessions: 1,
    })
    for (const collection of [passkeyCollections.accounts, passkeyCollections.credentials, passkeyCollections.sessions, passkeyCollections.pending]) {
      expect(await store.list(collection)).toEqual([])
    }
    expect(refused(await asKey({ action: 'admin-account-get', address: 'ana@example.com' }))).toBe('account-unknown')
    expect((await createPasskey('ana@example.com', await createDevice())).outcome).toBe('signed-up')
  })

  test('an admin removes any passkey, even the last, and ends sessions one by one or all at once', async () => {
    const { ok, asKey, endpoint, send, createPasskey, signUpIn } = await setup()
    const only = await createPasskey('ana@example.com', await createDevice())
    ok(responses['admin-passkey-remove'], await asKey({ action: 'admin-passkey-remove', id: only.passkey.id }))
    expect(ok(responses.session, await send({ action: 'session' })).session).toBeNull()

    const laptop = await createDevice()
    await createPasskey('bo@example.com', laptop)
    const phone = createBrowser(endpoint)
    await signUpIn(phone, laptop, 'bo@example.com', true)
    const { sessions } = ok(responses['admin-account-get'], await asKey({ action: 'admin-account-get', address: 'bo@example.com' }))
    const [first] = sessions

    const endOne = await asKey({ action: 'admin-sessions-end', address: 'bo@example.com', id: first?.id })
    expect(ok(responses['admin-sessions-end'], endOne).ended).toBe(1)
    expect(ok(responses['admin-sessions-end'], await asKey({ action: 'admin-sessions-end', address: 'bo@example.com' })).ended).toBe(1)
  })
})

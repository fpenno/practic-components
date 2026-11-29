import { describe, expect, test } from 'bun:test'
import { adapterFetch } from '../adapters/fetch'
import {
  passkeyProtocolVersion,
  schemaPasskeyError,
  schemaPasskeyResponses,
  schemaPasskeyResponses as responses,
  type PasskeyResponses,
} from '../protocol/actions'
import { passkeyCollections, schemaPasskeyAccount, schemaPasskeyCredential } from '../protocol/records'
import { storageRecord, type StorageEngine } from '../storage/engine'
import { limiterMemory } from '../limiters/memory'
import { storageMemory } from '../storage/memory'
import { passkeyServer } from './passkey-server'
import { policyMatches, policyRule } from './policy'
import { createBrowser, createDevice, createTestServer, post, type Answer } from './test-support'

const setup = createTestServer

/**
 * Write an app's sign-up setting and access entries to its config store, as an administrator would.
 *
 * @param store - The store.
 * @param signup - Who may sign up.
 * @param entries - Access entries, pattern to rule.
 */
async function configure(store: StorageEngine, signup: 'open' | 'invited' | 'closed', entries: Record<string, 'allowed' | 'denied'> = {}) {
  await store.create(passkeyCollections.settings, 'app', { signup })
  for (const [pattern, rule] of Object.entries(entries)) await store.create(passkeyCollections.access, pattern, { pattern, rule })
}

describe('sign-up', () => {
  test('is open by default: a code, a passkey, and an account with its name', async () => {
    const { send, ok, store, createPasskey } = setup()
    expect(ok(responses.info, await send({ action: 'info' }))).toEqual({ signup: 'open' })

    const created = await createPasskey('  Ana@Example.com ', await createDevice(), { displayName: 'Ana Lima', label: 'Work laptop' })

    expect(created.outcome).toBe('signed-up')
    expect(created.passkey).toMatchObject({ address: 'ana@example.com', kind: 'email', displayName: 'Ana Lima', label: 'Work laptop' })
    const account = schemaPasskeyAccount.parse(await store.get(passkeyCollections.accounts, 'ana@example.com'))
    expect(account).toMatchObject({ status: 'active', createdVia: 'signup', displayName: 'Ana Lima' })
    expect(schemaPasskeyCredential.parse(await store.get(passkeyCollections.credentials, created.passkey.id)).address).toBe('ana@example.com')
  })

  test('without a name, the account shows its address', async () => {
    const { createPasskey } = setup()
    expect((await createPasskey('bob@example.com', await createDevice())).passkey.displayName).toBe('bob@example.com')
  })

  test('a phone number is normalised and its code goes to the phone channel', async () => {
    const { createPasskey, outbox } = setup()
    const created = await createPasskey('+55 (11) 99999-8888', await createDevice())

    expect(created.passkey).toMatchObject({ address: '+5511999998888', kind: 'phone' })
    expect(outbox.messages('+5511999998888')).toHaveLength(1)
  })

  test('invited: only allowed addresses and domains get a code, and the answer never tells', async () => {
    const { store, send, ok, outbox, createPasskey } = setup()
    await configure(store, 'invited', { '@company.com': 'allowed', '@*.company.com': 'allowed', 'guest@gmail.com': 'allowed' })

    const strangers = ['eve@gmail.com', 'ana@company.com.evil.io', 'ana@notcompany.com']
    for (const address of strangers) {
      expect(ok(responses['send-code'], await send({ action: 'send-code', address })).expiresAt).toBeString()
      expect(outbox.messages(address)).toEqual([])
    }
    for (const address of ['ana@company.com', 'bo@eu.company.com', 'guest@gmail.com']) {
      expect((await createPasskey(address, await createDevice())).outcome).toBe('signed-up')
    }
    expect(schemaPasskeyAccount.parse(await store.get(passkeyCollections.accounts, 'ana@company.com')).createdVia).toBe('invited')
  })

  test('closed: nobody new signs up, not even invited addresses, while accounts still add passkeys', async () => {
    const { store, send, ok, outbox, createPasskey } = setup()
    const laptop = await createDevice()
    await createPasskey('ana@example.com', laptop)
    await configure(store, 'closed', { 'new@example.com': 'allowed' })

    ok(responses['send-code'], await send({ action: 'send-code', address: 'new@example.com' }))
    expect(outbox.messages('new@example.com')).toEqual([])
    expect((await createPasskey('ana@example.com', await createDevice())).outcome).toBe('passkey-added')
  })

  test('a denied entry wins over an allowed one', async () => {
    const { store, send, ok, outbox } = setup()
    await configure(store, 'invited', { '@company.com': 'allowed', 'leaver@company.com': 'denied' })

    ok(responses['send-code'], await send({ action: 'send-code', address: 'leaver@company.com' }))
    expect(outbox.messages('leaver@company.com')).toEqual([])
  })

  test('a code no longer signs up an address denied after it was sent', async () => {
    const { store, send, ok, refused, latestCode } = setup()
    ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
    await configure(store, 'open', { 'ana@example.com': 'denied' })

    expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code: latestCode('ana@example.com') }))).toBe('not-allowed')
  })

  test('of two sign-ups for one address at once, one wins and the other starts again', async () => {
    const { send, ok, refused, latestCode } = setup()
    const options = []
    for (let attempt = 0; attempt < 2; attempt++) {
      ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
      options.push(
        ok(
          responses['register-options'],
          await send({ action: 'register-options', address: 'ana@example.com', code: latestCode('ana@example.com') }),
        ),
      )
    }
    const [first, second] = options as [PasskeyResponses['register-options'], PasskeyResponses['register-options']]

    ok(responses.register, await send({ action: 'register', challenge: first.challenge, registration: (await createDevice()).register(first) }))
    expect(refused(await send({ action: 'register', challenge: second.challenge, registration: (await createDevice()).register(second) }))).toBe(
      'conflict',
    )
  })
})

describe('codes', () => {
  test('a wrong code is refused, and the fifth discards it', async () => {
    const { send, ok, refused, latestCode } = setup()
    ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
    const wrong = latestCode('ana@example.com') === '000000' ? '111111' : '000000'

    for (let attempt = 1; attempt < 5; attempt++)
      expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code: wrong }))).toBe('code-invalid')
    expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code: wrong }))).toBe('code-expired')
    expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code: latestCode('ana@example.com') }))).toBe('code-expired')
  })

  test('a code works once', async () => {
    const { send, ok, refused, latestCode } = setup()
    ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
    const code = latestCode('ana@example.com')

    ok(responses['register-options'], await send({ action: 'register-options', address: 'ana@example.com', code }))
    expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code }))).toBe('code-expired')
  })

  test('an expired code is refused', async () => {
    const { send, refused, store } = setup()
    await store.create(passkeyCollections.pending, 'code:ana@example.com', {
      type: 'code',
      address: 'ana@example.com',
      code: '123456',
      attempts: 0,
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    })
    expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code: '123456' }))).toBe('code-expired')
  })
})

describe('devices', () => {
  test('a second device joins the account under the same user handle, and the first is excluded', async () => {
    const { send, ok, latestCode, createPasskey } = setup()
    const laptop = await createDevice()
    const first = await createPasskey('ana@example.com', laptop)

    ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
    const options = ok(
      responses['register-options'],
      await send({ action: 'register-options', address: 'ana@example.com', code: latestCode('ana@example.com') }),
    )
    expect(options.outcome).toBe('passkey-added')
    expect(options.user.id).toBe(laptop.userId)
    expect(options.excludeCredentials.map(({ id }) => id)).toEqual([first.passkey.id])
  })
})

describe('sign-in', () => {
  test('a passkey signs in, and its counter and last use are stored', async () => {
    const { ok, store, createPasskey, signIn } = setup()
    const laptop = await createDevice()
    const { passkey } = await createPasskey('ana@example.com', laptop, { displayName: 'Ana' })

    expect(ok(responses['sign-in'], await signIn(laptop)).passkey).toMatchObject({ address: 'ana@example.com', displayName: 'Ana' })
    const stored = schemaPasskeyCredential.parse(await store.get(passkeyCollections.credentials, passkey.id))
    expect(stored.counter).toBe(1)
    expect(stored.lastUsedAt).toBeString()
  })

  test('a challenge signs in once', async () => {
    const { send, ok, refused, createPasskey } = setup()
    const laptop = await createDevice()
    await createPasskey('ana@example.com', laptop)
    const { challenge } = ok(responses['sign-in-options'], await send({ action: 'sign-in-options' }))
    const authentication = await laptop.sign(challenge)

    ok(responses['sign-in'], await send({ action: 'sign-in', challenge, authentication }))
    expect(refused(await send({ action: 'sign-in', challenge, authentication }))).toBe('challenge-expired')
  })

  test('a counter that did not move on is refused, as a cloned authenticator would show', async () => {
    const { store, refused, createPasskey, signIn } = setup()
    const laptop = await createDevice()
    const { passkey } = await createPasskey('ana@example.com', laptop)
    await store.update(passkeyCollections.credentials, passkey.id, { counter: 50 })

    expect(refused(await signIn(laptop))).toBe('verification-failed')
  })

  test('a disabled account, or a denied address, cannot sign in', async () => {
    const { store, refused, createPasskey, signIn } = setup()
    const laptop = await createDevice()
    await createPasskey('ana@example.com', laptop)

    await store.update(passkeyCollections.accounts, 'ana@example.com', { status: 'disabled' })
    expect(refused(await signIn(laptop))).toBe('not-allowed')

    await store.update(passkeyCollections.accounts, 'ana@example.com', { status: 'active' })
    await configure(store, 'open', { '@example.com': 'denied' })
    expect(refused(await signIn(laptop))).toBe('not-allowed')
  })

  test('an unknown passkey, or another account’s user handle, is refused', async () => {
    const { refused, createPasskey, signIn } = setup()
    expect(refused(await signIn(await createDevice()))).toBe('passkey-unknown')

    const laptop = await createDevice()
    await createPasskey('ana@example.com', laptop)
    laptop.userId = 'someone-else'
    expect(refused(await signIn(laptop))).toBe('verification-failed')
  })

  test('a passkey created on another host name is refused', async () => {
    const { send, ok, refused, latestCode } = setup()
    ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
    const options = ok(
      responses['register-options'],
      await send({ action: 'register-options', address: 'ana@example.com', code: latestCode('ana@example.com') }),
    )
    const registration = (await createDevice('https://evil.example')).register(options)

    expect(refused(await send({ action: 'register', challenge: options.challenge, registration }))).toBe('verification-failed')
  })
})

describe('the account name', () => {
  test('changes through the session, and clearing it shows the address again', async () => {
    const { send, ok, refused, createPasskey } = setup()
    await createPasskey('ana@example.com', await createDevice())

    const rename = async (displayName: string | null) =>
      ok(responses['update-account'], await send({ action: 'update-account', displayName })).passkey.displayName
    expect(await rename('Ana Lima')).toBe('Ana Lima')
    expect(await rename(null)).toBe('ana@example.com')

    ok(responses['sign-out'], await send({ action: 'sign-out' }))
    expect(refused(await send({ action: 'update-account', displayName: 'Eve' }))).toBe('session-required')
  })
})

describe('sessions', () => {
  test('a sign-up and a sign-in each open one, in an HttpOnly cookie under a hash of its token, replacing the browser’s last', async () => {
    const { send, ok, store, jar, createPasskey, signIn } = setup()
    const laptop = await createDevice()
    const created = await createPasskey('ana@example.com', laptop, { displayName: 'Ana Lima' })

    expect(created.session.token).toBeUndefined()
    const cookie = jar.get('practic_passkey_default') ?? ''
    expect(cookie).toHaveLength(43)
    const session = ok(responses.session, await send({ action: 'session' })).session
    expect(session?.passkey).toMatchObject({ address: 'ana@example.com', displayName: 'Ana Lima' })
    expect(Date.parse(session?.expiresAt ?? '') - Date.now()).toBeGreaterThan(14.9 * 24 * 3_600_000)

    const stored = await store.list(passkeyCollections.sessions)
    expect(stored).toHaveLength(1)
    expect(JSON.stringify(stored)).not.toContain(cookie)

    const signedIn = await signIn(laptop)
    // the browser's cookie is replaced, so the session it held ends
    expect(await store.list(passkeyCollections.sessions)).toHaveLength(1)
    expect(signedIn.setCookie).toMatch(/^practic_passkey_default=[\w-]+; Path=\/; Max-Age=\d+; HttpOnly; SameSite=Lax$/)
  })

  test('the cookie is Secure on any host but a local one', async () => {
    const { createPasskey, endpoint, latestCode } = setup()
    await createPasskey('ana@example.com', await createDevice())
    const remote = createBrowser(endpoint)
    const device = await createDevice('https://example.com')
    const url = 'https://example.com/api/passkey'
    await remote.send({ action: 'send-code', address: 'bob@example.com' }, { url })
    const options = schemaPasskeyResponses['register-options'].parse(
      (await remote.send({ action: 'register-options', address: 'bob@example.com', code: latestCode('bob@example.com') }, { url })).body,
    )
    const registered = await remote.send({ action: 'register', challenge: options.challenge, registration: device.register(options) }, { url })
    expect(registered.setCookie).toEndWith('; HttpOnly; SameSite=Lax; Secure')
  })

  test('without a session, session answers null and the account actions ask to sign in', async () => {
    const { send, ok, refused } = setup()
    expect(ok(responses.session, await send({ action: 'session' })).session).toBeNull()
    for (const action of ['passkeys', 'sign-out-everywhere']) expect(refused(await send({ action }))).toBe('session-required')
  })

  test('sign-out ends the session and clears the cookie', async () => {
    const { send, ok, jar, store, createPasskey } = setup()
    await createPasskey('ana@example.com', await createDevice())

    const signedOut = await send({ action: 'sign-out' })
    expect(signedOut.setCookie).toContain('Max-Age=0')
    expect(jar.size).toBe(0)
    expect(await store.list(passkeyCollections.sessions)).toEqual([])
    expect(ok(responses.session, await send({ action: 'session' })).session).toBeNull()
  })

  test('sign-out-everywhere ends the sessions of every device', async () => {
    const { send, ok, endpoint, createPasskey, store } = setup()
    const laptop = await createDevice()
    await createPasskey('ana@example.com', laptop)
    const phone = createBrowser(endpoint)
    const { challenge } = ok(responses['sign-in-options'], await phone.send({ action: 'sign-in-options' }))
    ok(responses['sign-in'], await phone.send({ action: 'sign-in', challenge, authentication: await laptop.sign(challenge) }))

    expect(ok(responses['sign-out-everywhere'], await send({ action: 'sign-out-everywhere' })).ended).toBe(2)
    expect(ok(responses.session, await phone.send({ action: 'session' })).session).toBeNull()
    expect(await store.list(passkeyCollections.sessions)).toEqual([])
  })

  test('a session ends after its lifetime, or after its idle limit, as the settings set them', async () => {
    const { send, ok, store, createPasskey } = setup()
    await store.create(passkeyCollections.settings, 'app', { session: { lifetimeHours: 1, idleHours: 0.5 } })
    await createPasskey('ana@example.com', await createDevice())
    const [{ key } = { key: '' }] = await store.list(passkeyCollections.sessions)

    await store.update(passkeyCollections.sessions, key, { lastSeenAt: new Date(Date.now() - 31 * 60_000).toISOString() })
    const idle = await send({ action: 'session' })
    expect(ok(responses.session, idle).session).toBeNull()
    expect(idle.setCookie).toContain('Max-Age=0')
    expect(await store.list(passkeyCollections.sessions)).toEqual([])

    await createPasskey('ana@example.com', await createDevice())
    const [{ key: next } = { key: '' }] = await store.list(passkeyCollections.sessions)
    await store.update(passkeyCollections.sessions, next, { expiresAt: new Date(Date.now() - 1).toISOString() })
    expect(ok(responses.session, await send({ action: 'session' })).session).toBeNull()
  })

  test('disabling the account ends its sessions', async () => {
    const { send, ok, store, createPasskey } = setup()
    await createPasskey('ana@example.com', await createDevice())
    await store.update(passkeyCollections.accounts, 'ana@example.com', { status: 'disabled' })
    expect(ok(responses.session, await send({ action: 'session' })).session).toBeNull()
  })

  test('a bearer token, asked for at sign-in, works without the cookie', async () => {
    const { send, ok, endpoint, createPasskey } = setup()
    const laptop = await createDevice()
    await createPasskey('ana@example.com', laptop)
    const { challenge } = ok(responses['sign-in-options'], await send({ action: 'sign-in-options' }))
    const { session } = ok(
      responses['sign-in'],
      await send({ action: 'sign-in', challenge, authentication: await laptop.sign(challenge), token: true }),
    )

    const authorization = `Bearer ${session.token ?? ''}`
    const answer = await post(endpoint, { action: 'session' }, { authorization })
    expect(ok(responses.session, answer).session?.passkey.address).toBe('ana@example.com')
    expect(refusedCode(await post(endpoint, { action: 'passkeys' }, { authorization: 'Bearer nope' }))).toBe('session-required')
  })

  test('passkey.session reads a request to the app’s own routes', async () => {
    const { server, jar, createPasskey } = setup()
    await createPasskey('ana@example.com', await createDevice())
    const cookie = `other=1; practic_passkey_default=${jar.get('practic_passkey_default') ?? ''}`

    expect((await server.session({ cookie }))?.passkey.address).toBe('ana@example.com')
    expect(await server.session({ cookie: 'practic_passkey_default=forged' })).toBeUndefined()
    expect(await server.session({ app: 'shop', cookie })).toBeUndefined()
  })
})

describe('managing passkeys', () => {
  test('lists, renames and removes the account’s passkeys, but keeps the last one', async () => {
    const { send, ok, refused, createPasskey } = setup()
    const laptop = await createDevice()
    const first = await createPasskey('ana@example.com', laptop, { label: 'Laptop' })
    // a moment later, as two devices are, so the list's creation order is known
    await Bun.sleep(5)
    const second = await createPasskey('ana@example.com', await createDevice(), { label: 'Phone' })

    const labels = async () => ok(responses.passkeys, await send({ action: 'passkeys' })).passkeys.map(({ label }) => label)
    expect(await labels()).toEqual(['Laptop', 'Phone'])
    expect(ok(responses['rename-passkey'], await send({ action: 'rename-passkey', id: first.passkey.id, label: 'Work laptop' })).passkey.label).toBe(
      'Work laptop',
    )

    ok(responses['remove-passkey'], await send({ action: 'remove-passkey', id: first.passkey.id }))
    expect(await labels()).toEqual(['Phone'])
    expect(refused(await send({ action: 'remove-passkey', id: second.passkey.id }))).toBe('last-passkey')
  })

  test('removing a passkey ends the sessions it opened, and another account’s passkey is out of reach', async () => {
    const { send, ok, refused, endpoint, createPasskey } = setup()
    const laptop = await createDevice()
    const first = await createPasskey('ana@example.com', laptop)
    const other = createBrowser(endpoint)
    const { challenge } = ok(responses['sign-in-options'], await other.send({ action: 'sign-in-options' }))
    ok(responses['sign-in'], await other.send({ action: 'sign-in', challenge, authentication: await laptop.sign(challenge) }))
    await createPasskey('ana@example.com', await createDevice())

    ok(responses['remove-passkey'], await send({ action: 'remove-passkey', id: first.passkey.id }))
    expect(ok(responses.session, await other.send({ action: 'session' })).session).toBeNull()
    // this browser signed in with the passkey that stays
    expect(ok(responses.session, await send({ action: 'session' })).session).not.toBeNull()

    const bob = await createPasskey('bob@example.com', await createDevice())
    await createPasskey('ana@example.com', await createDevice())
    expect(refused(await send({ action: 'rename-passkey', id: bob.passkey.id, label: 'Mine' }))).toBe('passkey-unknown')
  })
})

/**
 * The error code of a refused answer.
 *
 * @param answer - What the endpoint answered.
 */
const refusedCode = (answer: Answer) => schemaPasskeyError.parse(answer.body).error.code

describe('rate limits', () => {
  test('a fourth code to one address within 10 minutes is refused, with the seconds to wait, for any address', async () => {
    const { send, ok, refused, outbox, createPasskey } = setup()
    await createPasskey('ana@example.com', await createDevice())
    for (const address of ['ana@example.com', 'nobody@example.com']) {
      const sentBefore = outbox.messages(address).length
      for (let sent = sentBefore === 0 ? 0 : 1; sent < 3; sent++) ok(responses['send-code'], await send({ action: 'send-code', address }))
      const limited = await send({ action: 'send-code', address })
      expect(limited.status).toBe(429)
      expect(refused(limited)).toBe('rate-limited')
      expect(Number(limited.retryAfter)).toBeWithin(590, 601)
      expect(schemaPasskeyError.parse(limited.body).error.retryAfter).toBe(Number(limited.retryAfter))
    }
  })

  test('requests from one IP address beyond its limit are refused; without an IP that limit is skipped', async () => {
    const { store, endpoint } = setup()
    await store.create(passkeyCollections.settings, 'app', { limits: { requestsPerIp: { limit: 2, windowSeconds: 60 } } })
    const info = (ip?: string) => post(endpoint, { action: 'info' }, { ip })

    expect((await info('203.0.113.7')).status).toBe(200)
    expect((await info('203.0.113.7')).status).toBe(200)
    expect((await info('203.0.113.7')).status).toBe(429)
    expect((await info('203.0.113.8')).status).toBe(200)
    for (let request = 0; request < 3; request++) expect((await info()).status).toBe(200)
  })

  test('wrong codes count against the address, and its limit stops even a right one', async () => {
    const { store, send, ok, refused, latestCode } = setup()
    await store.create(passkeyCollections.settings, 'app', { limits: { failuresPerAddress: { limit: 2, windowSeconds: 900 } } })
    ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
    const code = latestCode('ana@example.com')
    const wrong = code === '000000' ? '111111' : '000000'

    expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code: wrong }))).toBe('code-invalid')
    expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code: wrong }))).toBe('code-invalid')
    expect(refused(await send({ action: 'register-options', address: 'ana@example.com', code }))).toBe('rate-limited')
  })

  test('passkeys that fail to verify count against the IP address', async () => {
    const { store, endpoint, createPasskey } = setup()
    await store.create(passkeyCollections.settings, 'app', { limits: { failuresPerIp: { limit: 1, windowSeconds: 900 } } })
    const laptop = await createDevice()
    await createPasskey('ana@example.com', laptop)
    const ip = '203.0.113.9'
    const attempt = async () => {
      const { challenge } = responses['sign-in-options'].parse((await post(endpoint, { action: 'sign-in-options' }, { ip })).body)
      const authentication = await laptop.sign(challenge)
      // a signature over another challenge fails to verify
      return post(
        endpoint,
        {
          action: 'sign-in',
          challenge,
          authentication: {
            ...authentication,
            response: { ...authentication.response, signature: (await laptop.sign(challenge)).response.signature },
          },
        },
        { ip },
      )
    }
    expect(refusedCode(await attempt())).toBe('verification-failed')
    expect(refusedCode(await attempt())).toBe('rate-limited')
  })

  test('one limiter shared by several apps keeps their counts apart', async () => {
    const { send, ok, store } = setup({ limiter: limiterMemory() })
    await store.create(passkeyCollections.apps, 'other', {})
    for (let sent = 0; sent < 3; sent++) ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
    ok(responses['send-code'], await send({ app: 'other', action: 'send-code', address: 'ana@example.com' }))
  })
})

describe('requests', () => {
  test('a request that is not an action, or names an unknown app, is refused', async () => {
    const { send, refused } = setup()
    expect(refused(await send({ action: 'fly' }))).toBe('invalid-request')
    expect(refused(await send({ action: 'send-code', address: 'not an address' }))).toBe('invalid-request')
    expect(refused(await send({ app: 'other', action: 'info' }))).toBe('unknown-app')
  })

  test('a request naming another protocol is refused as that, and one naming none is taken to speak this one', async () => {
    const { send, ok, refused } = setup()
    expect(refused(await send({ protocol: passkeyProtocolVersion + 1, action: 'info' }))).toBe('protocol-mismatch')
    // even when its fields are ones this version would not take
    expect(refused(await send({ protocol: passkeyProtocolVersion + 1, action: 'fly' }))).toBe('protocol-mismatch')
    ok(responses.info, await send({ protocol: passkeyProtocolVersion, action: 'info' }))
    ok(responses.info, await send({ action: 'info' }))
  })

  test('the outbox answers only on a server that has one', async () => {
    const { send, ok, refused } = setup()
    ok(responses['send-code'], await send({ action: 'send-code', address: 'ana@example.com' }))
    expect(ok(responses.outbox, await send({ action: 'outbox', address: 'ana@example.com' })).messages).toHaveLength(1)

    const without = adapterFetch(passkeyServer({ root: storageMemory() }))
    expect(refused(await post(without, { action: 'outbox', address: 'ana@example.com' }))).toBe('outbox-disabled')
  })

  test('a record stored in a broken shape fails the server, not the request', async () => {
    const { store, send, refused } = setup()
    await store.create(passkeyCollections.accounts, 'ana@example.com', storageRecord({ address: 'ana@example.com' }))
    const quiet = console.error
    console.error = () => undefined
    const result = await send({ action: 'send-code', address: 'ana@example.com' })
    console.error = quiet
    expect(result.status).toBe(500)
    expect(refused(result)).toBe('server-error')
  })
})

describe('policy', () => {
  const ana = { value: 'ana@company.com', kind: 'email' as const }
  test('domains match whole, subdomains only with @*.', () => {
    expect(policyMatches('@company.com', ana)).toBe(true)
    expect(policyMatches('@Company.COM', ana)).toBe(true)
    expect(policyMatches('@*.company.com', ana)).toBe(false)
    expect(policyMatches('@*.company.com', { value: 'bo@eu.company.com', kind: 'email' })).toBe(true)
    expect(policyMatches('@company.com', { value: 'ana@company.com.evil.io', kind: 'email' })).toBe(false)
    expect(policyMatches('+55 11 99999-8888', { value: '+5511999998888', kind: 'phone' })).toBe(true)
  })
  test('denied wins', () => {
    expect(
      policyRule(
        [
          { pattern: '@company.com', rule: 'allowed' },
          { pattern: 'ana@company.com', rule: 'denied' },
        ],
        ana,
      ),
    ).toBe('denied')
  })
})

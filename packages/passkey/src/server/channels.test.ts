import { describe, expect, test } from 'bun:test'
import { adapterFetch } from '../adapters/fetch'
import type { Channel, ChannelMessage } from '../channels/channel'
import { channelConsole } from '../channels/console'
import { channelIsOutbox, channelOutbox, type ChannelOutbox } from '../channels/outbox'
import { schemaPasskeyError } from '../protocol/actions'
import { passkeyCollections, type PasskeyApp } from '../protocol/records'
import { storageRecord } from '../storage/engine'
import { storageMemory } from '../storage/memory'
import { passkeyServer } from './passkey-server'
import { post } from './test-support'

/** A channel that keeps what it was asked to send. */
function channelRecorder() {
  const sent: ChannelMessage[] = []
  const channel: Channel = {
    send: (message) => {
      sent.push(message)
    },
  }
  return { channel, sent }
}

/**
 * An endpoint whose root store holds the app records given, over the channels given.
 *
 * @param channels - Channels by name.
 * @param apps - App records by id.
 */
async function setup(channels: Record<string, Channel>, apps: Record<string, Pick<PasskeyApp, 'channels'>> = {}) {
  const root = storageMemory()
  for (const [id, app] of Object.entries(apps)) await root.create(passkeyCollections.apps, id, storageRecord(app))
  const endpoint = adapterFetch(passkeyServer({ root, channels }))
  return (body: object) => post(endpoint, body)
}

/**
 * Silence the console while an action runs, keeping what it printed.
 *
 * @param action - What runs.
 */
async function capture<T>(action: () => Promise<T>) {
  const printed: string[] = []
  const [log, error] = [console.log, console.error]
  console.log = (line: string) => printed.push(line)
  console.error = () => undefined
  try {
    return { result: await action(), printed }
  } finally {
    console.log = log
    console.error = error
  }
}

describe('channels', () => {
  test('an app sends email and phone codes through the channels its record chooses', async () => {
    const [mail, sms] = [channelRecorder(), channelRecorder()]
    const send = await setup({ mail: mail.channel, sms: sms.channel }, { shop: { channels: { email: 'mail', phone: 'sms' } } })

    await send({ app: 'shop', action: 'send-code', address: 'ana@example.com' })
    await send({ app: 'shop', action: 'send-code', address: '+55 11 99999-8888' })

    expect(mail.sent.map(({ app, address }) => `${app} ${address.value}`)).toEqual(['shop ana@example.com'])
    expect(sms.sent.map(({ address }) => address)).toEqual([{ value: '+5511999998888', kind: 'phone' }])
    expect(mail.sent[0]?.code).toMatch(/^\d{6}$/)
  })

  test('a kind an app does not choose for goes to the channel named default', async () => {
    const [mail, fallback] = [channelRecorder(), channelRecorder()]
    const send = await setup({ mail: mail.channel, default: fallback.channel }, { shop: { channels: { email: 'mail' } } })

    await send({ app: 'shop', action: 'send-code', address: '+5511999998888' })
    await send({ action: 'send-code', address: 'ana@example.com' })

    expect(fallback.sent.map(({ app, address }) => `${app} ${address.value}`)).toEqual(['shop +5511999998888', 'default ana@example.com'])
    expect(mail.sent).toEqual([])
  })

  test('without a default channel, codes are printed to the console', async () => {
    const send = await setup({})
    const { printed } = await capture(() => send({ action: 'send-code', address: 'ana@example.com' }))

    expect(printed.join('\n')).toMatch(/default: code \d{6} for ana@example\.com/)
  })

  test('an app choosing a channel the server does not register fails the server, not the request', async () => {
    const send = await setup({}, { shop: { channels: { email: 'mail' } } })
    const { result } = await capture(() => send({ app: 'shop', action: 'send-code', address: 'ana@example.com' }))

    expect(result.status).toBe(500)
  })

  test('the outbox answers only for an app whose channel keeps its codes', async () => {
    const outbox = channelOutbox({ log: false })
    const send = await setup(
      { outbox, console: channelConsole() },
      { demo: { channels: { email: 'outbox' } }, shop: { channels: { email: 'console' } } },
    )
    await send({ app: 'demo', action: 'send-code', address: 'ana@example.com' })

    const read = await send({ app: 'demo', action: 'outbox', address: 'ana@example.com' })
    expect(read.status).toBe(200)
    expect(JSON.stringify(read.body)).toContain(outbox.messages('ana@example.com')[0]?.code ?? 'none')
    expect(schemaPasskeyError.parse((await send({ app: 'shop', action: 'outbox', address: 'ana@example.com' })).body).error.code).toBe(
      'outbox-disabled',
    )
  })
})

describe('an outbox shared by several servers', () => {
  test('may read its codes as a promise, which the outbox action awaits', async () => {
    // as an outbox kept in a store would, for the serverless instances of one deployment
    const memory = channelOutbox({ log: false })
    const shared: ChannelOutbox = { send: memory.send, messages: (address) => Promise.resolve(memory.messages(address)) }
    const send = await setup({ shared }, { demo: { channels: { email: 'shared' } } })
    await send({ app: 'demo', action: 'send-code', address: 'ana@example.com' })

    const read = await send({ app: 'demo', action: 'outbox', address: 'ana@example.com' })
    expect(read.status).toBe(200)
    expect(JSON.stringify(read.body)).toContain(memory.messages('ana@example.com')[0]?.code ?? 'none')
  })
})

describe('channelOutbox', () => {
  test('keeps the newest codes per address, up to its limit, and is told apart from other channels', async () => {
    const outbox = channelOutbox({ limit: 2, log: false })
    for (const code of ['111111', '222222', '333333']) {
      await outbox.send({ app: 'default', address: { value: 'ana@example.com', kind: 'email' }, code, expiresAt: new Date() })
    }

    expect(outbox.messages('ana@example.com').map(({ code }) => code)).toEqual(['333333', '222222'])
    expect(outbox.messages('bob@example.com')).toEqual([])
    expect(channelIsOutbox(outbox)).toBe(true)
    expect(channelIsOutbox(channelConsole())).toBe(false)
  })
})

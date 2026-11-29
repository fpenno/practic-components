import { describe, expect, spyOn, test } from 'bun:test'
import { passkeyProtocolVersion } from '../protocol/actions'
import { PasskeyClientError, passkeyClient } from './passkey-client'

describe('passkeyClient', () => {
  test('names the protocol it speaks in every request, and raises a refusal for it by its code', async () => {
    const sent: string[] = []
    // a server speaking another protocol; `typeof fetch` also carries Bun's `preconnect`, kept as it is
    const refusing: typeof fetch = Object.assign(
      (_input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
        if (typeof init?.body === 'string') sent.push(init.body)
        return Promise.resolve(
          Response.json(
            { error: { code: 'protocol-mismatch', message: 'This page speaks passkey protocol 1, and the server 2. Reload the page.' } },
            { status: 400 },
          ),
        )
      },
      { preconnect: globalThis.fetch.preconnect },
    )
    const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(refusing)

    let refusal: PasskeyClientError | undefined
    try {
      await passkeyClient().info()
    } catch (error) {
      if (error instanceof PasskeyClientError) refusal = error
    }
    fetchSpy.mockRestore()

    expect(JSON.parse(sent[0] ?? '{}')).toMatchObject({ action: 'info', protocol: passkeyProtocolVersion })
    expect(refusal?.code).toBe('protocol-mismatch')
  })
})

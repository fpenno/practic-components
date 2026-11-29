import { describe, expect, test } from 'bun:test'
import fc from 'fast-check'
import { passkeyProtocolVersion, schemaPasskeyError, schemaPasskeyRequest } from '../protocol/actions'
import { createTestServer } from './test-support'

// Properties over generated requests, beside the chosen ones in `passkey-server.test.ts`: whatever a page, a script or
// an attacker sends, the server answers with a success or a refusal it names, never by failing. A 500 would mean a
// request reached code that did not expect it.

/** Every action the protocol has, read from its schema, so a new action is covered without editing this test. */
const actions = schemaPasskeyRequest.options.map((option) => option.shape.action.value)

/** The field names the actions read, so generated requests reach each action's own validation, not only the envelope. */
const fields = ['app', 'protocol', 'address', 'code', 'label', 'name', 'displayName', 'id', 'credential', 'userId', 'token', 'pattern', 'settings']

/** Any JSON object, and objects shaped like each action with any values in its fields. */
const requestBody = fc.oneof(
  fc.object(),
  fc
    .record({
      action: fc.constantFrom(...actions),
      rest: fc.dictionary(fc.constantFrom(...fields), fc.oneof(fc.jsonValue(), fc.constant(passkeyProtocolVersion)), { maxKeys: 5 }),
    })
    .map(({ action, rest }) => ({ ...rest, action })),
)

describe('requests, for every generated body', () => {
  test('are answered with a success or a named refusal, never a server error', async () => {
    // one server for the run, as one endpoint meets every request; its limits answer 429, a named refusal too
    const { send } = createTestServer()
    await fc.assert(
      fc.asyncProperty(requestBody, async (body) => {
        const answer = await send(body)
        expect(answer.status).toBeLessThan(500)
        if (answer.status >= 400) expect(schemaPasskeyError.safeParse(answer.body).success).toBe(true)
      }),
      { numRuns: 300 },
    )
  })
})

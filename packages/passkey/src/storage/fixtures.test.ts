import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import packageJson from '../../package.json' with { type: 'json' }
import { passkeyCollections, schemaPasskeyAccount, schemaPasskeyCredential, schemaPasskeySettings } from '../protocol/records'
import { storageJsonDocument } from './json-document'

// JSON document stores as each release wrote them, one file per release in `fixtures/`, which every later release must
// still read through its engine and record schemas: a server upgraded in place keeps its accounts and passkeys. Each
// release adds its own, copied from a store its own flows wrote (a verify-passkey run: `check-…@example.com` accounts).

const fixturesRoot = path.join(import.meta.dirname, 'fixtures')
const fixtures = readdirSync(fixturesRoot)
  .filter((file) => file.endsWith('.json'))
  .map((file) => ({ release: path.basename(file, '.json'), text: readFileSync(path.join(fixturesRoot, file), 'utf8') }))

/** Each collection a fixture holds, and the schema its records must still satisfy. */
const recordSchemas = [
  [passkeyCollections.settings, schemaPasskeySettings],
  [passkeyCollections.accounts, schemaPasskeyAccount],
  [passkeyCollections.credentials, schemaPasskeyCredential],
] as const

describe('stores written by earlier releases', () => {
  test.each(fixtures)("$release's records read back through this release's engine and schemas", async ({ text }) => {
    const engine = storageJsonDocument({ read: () => Promise.resolve(text), write: () => Promise.resolve() })
    for (const [collection, schema] of recordSchemas) {
      const entries = await engine.list(collection)
      expect(entries.length).toBeGreaterThan(0)
      for (const { key, record } of entries) expect([key, schema.safeParse(record).error?.message]).toEqual([key, undefined])
    }
  })

  test('this release has its fixture', () => {
    // a release without one: copy a store it wrote into `fixtures/<version>.json`, keeping only test accounts
    expect(fixtures.map(({ release }) => release)).toContain(packageJson.version)
  })
})

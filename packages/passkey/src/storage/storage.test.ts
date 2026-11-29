import { afterAll, describe, expect, test } from 'bun:test'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { storageContract } from './contract'
import { StorageError } from './engine'
import { storageFilesystem } from './filesystem'
import { storageMemory } from './memory'
import { storageMigrate } from './migrate'
import { storageNamespace } from './namespace'

const folder = await mkdtemp(path.join(tmpdir(), 'practic-passkey-storage-'))
afterAll(() => rm(folder, { recursive: true, force: true }))

describe('storageMemory meets the storage contract', () => {
  for (const check of storageContract(() => storageMemory())) test(check.name, check.run)
})

describe('storageNamespace meets the storage contract, and keeps its collections apart', () => {
  for (const check of storageContract(() => storageNamespace(storageMemory(), 'shop'))) test(check.name, check.run)

  test('two namespaces of one engine never meet', async () => {
    const shared = storageMemory()
    await storageNamespace(shared, 'a').create('accounts', 'ana', { app: 'a' })
    await storageNamespace(shared, 'b').create('accounts', 'ana', { app: 'b' })

    expect(await storageNamespace(shared, 'a').get('accounts', 'ana')).toEqual({ app: 'a' })
    expect(await shared.get('a/accounts', 'ana')).toEqual({ app: 'a' })
    expect(await shared.get('accounts', 'ana')).toBeUndefined()
  })
})

describe('storageFilesystem meets the storage contract', () => {
  for (const check of storageContract(() => storageFilesystem({ path: path.join(folder, `${crypto.randomUUID()}.json`) })))
    test(check.name, check.run)
})

describe('storageFilesystem', () => {
  test('creates its folder, writes a readable document, and leaves no temporary file', async () => {
    const file = path.join(folder, 'nested', 'store.json')
    const engine = storageFilesystem({ path: file })
    await engine.create('accounts', 'ana', { name: 'Ana' })

    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ version: 1, collections: { accounts: { ana: { name: 'Ana' } } } })
    expect(await readdir(path.dirname(file))).toEqual(['store.json'])
  })

  test('sees what was written to the file directly', async () => {
    const file = path.join(folder, 'edited.json')
    const engine = storageFilesystem({ path: file })
    await engine.create('settings', 'app', { signup: 'open' })
    await writeFile(file, JSON.stringify({ version: 1, collections: { settings: { app: { signup: 'invited' } } } }))

    expect(await engine.get('settings', 'app')).toEqual({ signup: 'invited' })
  })

  test('refuses a document that is not a store, instead of treating it as empty', async () => {
    const file = path.join(folder, 'broken.json')
    await writeFile(file, JSON.stringify({ accounts: [] }))

    expect(
      await storageFilesystem({ path: file })
        .get('accounts', 'ana')
        .catch((error: Error) => error),
    ).toBeInstanceOf(Error)
  })
})

describe('storageJsonDocument', () => {
  test('drops expired records when it writes, and keeps the rest', async () => {
    const engine = storageMemory()
    await engine.create('pending', 'old', { expiresAt: new Date(Date.now() - 1000).toISOString() })
    await engine.create('pending', 'new', { expiresAt: new Date(Date.now() + 60_000).toISOString() })

    expect((await engine.list('pending')).map(({ key }) => key)).toEqual(['new'])
  })

  test('a failed operation does not stop the ones after it', async () => {
    const engine = storageMemory()
    const refused = engine.update('accounts', 'ana', { name: 'Ana' })
    const created = engine.create('accounts', 'bob', { name: 'Bob' })

    expect(await refused.catch((error: Error) => error)).toBeInstanceOf(StorageError)
    await created
    expect(await engine.get('accounts', 'bob')).toEqual({ name: 'Bob' })
  })

  test('starts from a seed document', async () => {
    const engine = storageMemory(JSON.stringify({ version: 1, collections: { settings: { app: { signup: 'closed' } } } }))

    expect(await engine.get('settings', 'app')).toEqual({ signup: 'closed' })
  })
})

describe('storageMigrate', () => {
  test('copies every record of the collections given, under the same keys', async () => {
    const from = storageMemory()
    await from.create('accounts', 'ana', { name: 'Ana' })
    await from.create('passkeys', 'key-1', { address: 'ana' })
    await from.create('pending', 'code-1', { code: '123456' })
    const to = storageFilesystem({ path: path.join(folder, 'migrated.json') })

    expect(await storageMigrate(from, to, ['accounts', 'passkeys'])).toEqual({ accounts: 1, passkeys: 1 })
    expect(await to.get('accounts', 'ana')).toEqual({ name: 'Ana' })
    expect(await to.get('passkeys', 'key-1')).toEqual({ address: 'ana' })
    expect(await to.get('pending', 'code-1')).toBeUndefined()
  })

  test('stops rather than overwrite a record the target holds', async () => {
    const from = storageMemory()
    await from.create('accounts', 'ana', { name: 'Ana' })
    const to = storageMemory()
    await to.create('accounts', 'ana', { name: 'Kept' })

    expect(await storageMigrate(from, to, ['accounts']).catch((error: Error) => error)).toMatchObject({ kind: 'exists' })
    expect(await to.get('accounts', 'ana')).toEqual({ name: 'Kept' })
  })
})

import { StorageError, type StorageEngine, type StorageErrorKind, type StorageMatch, type StoragePage } from './engine'

/** One behaviour every storage engine must show: run it, and it throws when the engine does not. */
export type StorageContractCheck = {
  name: string
  run: () => Promise<void>
}

/**
 * Throw when two values differ, comparing them as JSON.
 *
 * @param label - What is compared, as the failure reads.
 * @param actual - Value found.
 * @param expected - Value required.
 */
function expectEqual<T>(label: string, actual: T, expected: T) {
  const [found, wanted] = [JSON.stringify(actual), JSON.stringify(expected)]
  if (found !== wanted) throw new Error(`${label}: got ${found}, want ${wanted}`)
}

/**
 * Throw unless an operation rejects with a `StorageError` of the kind given.
 *
 * @param label - What is attempted, as the failure reads.
 * @param operation - The write expected to be refused.
 * @param kind - Why it must be refused.
 */
async function expectRefused<T>(label: string, operation: Promise<T>, kind: StorageErrorKind) {
  const outcome = await operation.then(
    () => 'accepted',
    (error: Error) => (error instanceof StorageError ? error.kind : `${error.name}: ${error.message}`),
  )
  if (outcome !== kind) throw new Error(`${label}: got ${outcome}, want StorageError ${kind}`)
}

/**
 * The behaviours the passkey server relies on, as checks any engine runs against itself with any test runner, such as
 * `for (const check of storageContract(create)) test(check.name, check.run)`. Each check starts from a new, empty engine,
 * so a database engine should give each one its own namespace. The concurrency checks prove what a single process sees;
 * an engine shared by several processes must keep the same guarantees with its store's own atomic operations.
 *
 * @param create - Makes a new, empty engine for one check.
 */
export function storageContract(create: () => StorageEngine | Promise<StorageEngine>): StorageContractCheck[] {
  const checks: Record<string, (engine: StorageEngine) => Promise<void>> = {
    'a missing record reads as undefined': async (engine) => {
      expectEqual('get', await engine.get('accounts', 'ana'), undefined)
      expectEqual('list', await engine.list('accounts'), [])
      expectEqual('delete', await engine.delete('accounts', 'ana'), undefined)
    },

    'a created record reads back, in its own collection only': async (engine) => {
      await engine.create('accounts', 'ana', { name: 'Ana', tags: ['a'], profile: { age: 30 } })
      expectEqual('get', await engine.get('accounts', 'ana'), { name: 'Ana', tags: ['a'], profile: { age: 30 } })
      expectEqual('other collection', await engine.get('passkeys', 'ana'), undefined)
    },

    'create refuses a key that exists, and keeps the record': async (engine) => {
      await engine.create('accounts', 'ana', { name: 'Ana' })
      await expectRefused('second create', engine.create('accounts', 'ana', { name: 'Other' }), 'exists')
      expectEqual('kept', await engine.get('accounts', 'ana'), { name: 'Ana' })
    },

    'update merges fields and returns the record': async (engine) => {
      await engine.create('accounts', 'ana', { name: 'Ana', status: 'active' })
      expectEqual('returned', await engine.update('accounts', 'ana', { name: 'Ana Lima' }), { name: 'Ana Lima', status: 'active' })
      expectEqual('stored', await engine.get('accounts', 'ana'), { name: 'Ana Lima', status: 'active' })
    },

    'update refuses a missing record': async (engine) => {
      await expectRefused('update', engine.update('accounts', 'ana', { name: 'Ana' }), 'missing')
      expectEqual('not created', await engine.get('accounts', 'ana'), undefined)
    },

    'a conditional update applies only while the condition holds': async (engine) => {
      await engine.create('passkeys', 'key-1', { counter: 1 })
      await engine.update('passkeys', 'key-1', { counter: 2 }, { counter: 1 })
      await expectRefused('stale update', engine.update('passkeys', 'key-1', { counter: 9 }, { counter: 1 }), 'conflict')
      expectEqual('stored', await engine.get('passkeys', 'key-1'), { counter: 2 })
    },

    'delete returns the record once': async (engine) => {
      await engine.create('pending', 'code-1', { code: '123456' })
      expectEqual('first delete', await engine.delete('pending', 'code-1'), { code: '123456' })
      expectEqual('second delete', await engine.delete('pending', 'code-1'), undefined)
      expectEqual('get', await engine.get('pending', 'code-1'), undefined)
    },

    'list returns every record, or those matching where': async (engine) => {
      await engine.create('passkeys', 'key-1', { address: 'ana@example.com', label: 'Laptop' })
      await engine.create('passkeys', 'key-2', { address: 'bob@example.com', label: 'Phone' })
      await engine.create('passkeys', 'key-3', { address: 'ana@example.com', label: 'Phone' })
      const keys = async (where?: { address: string }) => (await engine.list('passkeys', where)).map(({ key }) => key).sort()
      expectEqual('all', await keys(), ['key-1', 'key-2', 'key-3'])
      expectEqual('where', await keys({ address: 'ana@example.com' }), ['key-1', 'key-3'])
      expectEqual('no match', await keys({ address: 'eve@example.com' }), [])
    },

    'list keeps key order, and pages by limit and after': async (engine) => {
      for (const key of ['c', 'a', 'd', 'b', 'e']) await engine.create('accounts', key, { status: key === 'b' ? 'disabled' : 'active' })
      const keys = async (where?: StorageMatch, page?: StoragePage) => (await engine.list('accounts', where, page)).map(({ key }) => key)
      expectEqual('ordered', await keys(), ['a', 'b', 'c', 'd', 'e'])
      expectEqual('first page', await keys(undefined, { limit: 2 }), ['a', 'b'])
      expectEqual('next page', await keys(undefined, { limit: 2, after: 'b' }), ['c', 'd'])
      expectEqual('last page', await keys(undefined, { limit: 2, after: 'd' }), ['e'])
      expectEqual('where, paged', await keys({ status: 'active' }, { limit: 2, after: 'a' }), ['c', 'd'])
    },

    'records read are copies, so changing them changes nothing stored': async (engine) => {
      await engine.create('accounts', 'ana', { tags: ['a'] })
      const read = await engine.get('accounts', 'ana')
      if (read && Array.isArray(read.tags)) read.tags.push('changed')
      expectEqual('stored', await engine.get('accounts', 'ana'), { tags: ['a'] })
    },

    'of two creates of one key at once, exactly one wins': async (engine) => {
      const outcomes = await Promise.allSettled([
        engine.create('accounts', 'ana', { by: 'first' }),
        engine.create('accounts', 'ana', { by: 'second' }),
      ])
      expectEqual('fulfilled', outcomes.filter(({ status }) => status === 'fulfilled').length, 1)
    },

    'of two conditional updates from one value at once, exactly one wins': async (engine) => {
      await engine.create('passkeys', 'key-1', { counter: 1 })
      const outcomes = await Promise.allSettled([
        engine.update('passkeys', 'key-1', { counter: 2 }, { counter: 1 }),
        engine.update('passkeys', 'key-1', { counter: 3 }, { counter: 1 }),
      ])
      expectEqual('fulfilled', outcomes.filter(({ status }) => status === 'fulfilled').length, 1)
    },

    'of two deletes of one record at once, exactly one receives it': async (engine) => {
      await engine.create('pending', 'code-1', { code: '123456' })
      const taken = await Promise.all([engine.delete('pending', 'code-1'), engine.delete('pending', 'code-1')])
      expectEqual('received', taken.filter((record) => record !== undefined).length, 1)
    },
  }

  return Object.entries(checks).map(([name, check]) => ({ name, run: async () => check(await create()) }))
}

import { describe, expect, spyOn, test } from 'bun:test'

describe('buiCopyRegister', () => {
  test('stays quiet for one copy used again, and warns once when a second copy joins', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined)
    // each query loads the module afresh, as a second installed version or a second bundle would
    const first = await import('@/lib/copies?copy=first')
    const second = await import('@/lib/copies?copy=second')

    first.buiCopyRegister()
    first.buiCopyRegister()
    expect(warn).not.toHaveBeenCalled()
    second.buiCopyRegister()
    second.buiCopyRegister()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('@practic/bui is loaded more than once')
    warn.mockRestore()
  })
})

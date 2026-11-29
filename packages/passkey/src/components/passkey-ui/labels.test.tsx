import { PasskeyClientError, passkeyErrorMessage } from '@/lib/passkey-client'
import { passkeyLabelsEn } from '@/translations/labels-en'
import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { PasskeyContinue } from './passkey-continue'
import { PasskeyCreate } from './passkey-create'

describe('labels', () => {
  test('errors are worded by their code in the labels given, the browser’s by name, a wait in minutes or seconds', () => {
    const errors = { ...passkeyLabelsEn.errors, 'code-invalid': 'Código errado.' }
    expect(passkeyErrorMessage(new PasskeyClientError('code-invalid', 'That code is not the one we sent.'), errors)).toBe('Código errado.')
    expect(passkeyErrorMessage(new PasskeyClientError('rate-limited', 'Too many', 600), errors)).toBe('Too many attempts. Try again in 10 minutes.')
    expect(passkeyErrorMessage(new PasskeyClientError('rate-limited', 'Too many', 30), errors)).toBe('Too many attempts. Try again in 30 seconds.')
    expect(passkeyErrorMessage(new DOMException('', 'NotAllowedError'), errors)).toBe(errors.cancelled)
    expect(passkeyErrorMessage('a library message', errors)).toBe('a library message')
  })

  test('each component shows the labels it is given, and no others', () => {
    const create = { ...passkeyLabelsEn.create, send: 'Criar passkey', address: 'E-mail ou telefone' }
    const html = renderToString(
      <>
        <PasskeyCreate labels={{ create, errors: passkeyLabelsEn.errors }} />
        <PasskeyContinue labels={{ continue: { ...passkeyLabelsEn.continue, pick: 'Entrar com passkey' }, errors: passkeyLabelsEn.errors }} />
      </>,
    )
    expect(html).toContain('Criar passkey')
    expect(html).toContain('E-mail ou telefone')
    expect(html).toContain('Entrar com passkey')
    expect(html).not.toContain(passkeyLabelsEn.create.send)
    expect(html).not.toContain(passkeyLabelsEn.continue.pick)
    expect(html).toContain(passkeyLabelsEn.continue.legend)
  })

  test('without labels, each component shows its English texts', () => {
    const html = renderToString(
      <>
        <PasskeyCreate />
        <PasskeyContinue />
      </>,
    )
    expect(html).toContain(passkeyLabelsEn.create.legend)
    expect(html).toContain(passkeyLabelsEn.create.send)
    expect(html).toContain(passkeyLabelsEn.continue.pick)
  })

  test('labels replace only the texts they give, and the rest of the group stays in English', () => {
    const html = renderToString(<PasskeyCreate labels={{ create: { send: 'Criar passkey' } }} />)
    expect(html).toContain('Criar passkey')
    expect(html).not.toContain(passkeyLabelsEn.create.send)
    expect(html).toContain(passkeyLabelsEn.create.legend)
    expect(html).toContain(passkeyLabelsEn.create.address)
  })
})

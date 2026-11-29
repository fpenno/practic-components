import { PasskeyCreate } from '@practic/passkey/ui'

import '@practic/bui/themes/barebones.css'

/**
 * The README's labels example: the create form in Portuguese, its texts and errors given as its labels, replacing a
 * few of the quick start's English ones.
 */
export function TranslatedCreate() {
  return (
    <PasskeyCreate
      labels={{
        create: { legend: 'Criar uma passkey', address: 'E-mail ou telefone', send: 'Criar passkey' },
        errors: { 'code-invalid': 'Esse não é o código enviado.' },
      }}
    />
  )
}

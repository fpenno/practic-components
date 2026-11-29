import { passkeyCodeLength } from '@/protocol/actions'
import { Button, Fieldset } from '@practic/bui'
import { ButtonIcon, FieldWidget, OTPFieldWidget } from '@practic/bui/widgets'
import { createContext, use, type FormEvent, type ReactNode } from 'react'
import { deviceStorageKey } from '@/components/passkey/device-passkeys'
import { PasskeyAlert } from './passkey-alert'
import { usePasskeyCreate, type PasskeyCreateStep, type UsePasskeyCreateOptions } from '@/components/passkey/use-passkey-create'

export type PasskeyCreateRootProps = UsePasskeyCreateOptions & {
  /** Title of the form; the labels' `create.legend`, or `create.legendClosed` while sign-up is closed, unless given. */
  legend?: Fieldset.Legend.Props['children']
  /** The parts, in the layout wanted. */
  children: ReactNode
}

export type PasskeyCreateProps = UsePasskeyCreateOptions &
  Pick<PasskeyCreateRootProps, 'legend'> & {
    /** What the button that sends the code shows; the labels' `create.send` unless given. */
    children?: Button.Props['children']
  }

const CreateContext = createContext<ReturnType<typeof usePasskeyCreate> | null>(null)

/** The form's state, for the parts inside `PasskeyCreate.Root`. */
function useCreate() {
  const create = use(CreateContext)
  if (!create) throw new Error('PasskeyCreate parts belong inside PasskeyCreate.Root.')
  return create
}

/**
 * A text field of a submitted form.
 *
 * @param event - Submit event of the form.
 * @param name - Name of the field.
 */
const formText = (event: FormEvent<HTMLFormElement>, name: string) => {
  const value = new FormData(event.currentTarget).get(name)
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * The form that holds the parts and runs the steps: submitting it sends the code, then confirms it.
 *
 * @param props - Root props.
 */
function Root({ legend, children, ...options }: PasskeyCreateRootProps) {
  const create = usePasskeyCreate(options)
  const title = legend ?? (create.signup === 'closed' ? create.labels.create.legendClosed : create.labels.create.legend)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (create.step.name === 'address') void create.sendCode(formText(event, 'address'))
    else if (create.step.name === 'code') {
      void create.confirm({
        code: formText(event, 'code'),
        label: formText(event, 'label') || undefined,
        displayName: formText(event, 'displayName') || undefined,
      })
    }
  }

  return (
    <CreateContext value={create}>
      <form
        aria-label={typeof title === 'string' ? title : undefined}
        onSubmit={handleSubmit}
      >
        <Fieldset.Root
          className='items-start'
          disabled={create.pending}
        >
          <Fieldset.Legend>{title}</Fieldset.Legend>
          {children}
        </Fieldset.Root>
      </form>
    </CreateContext>
  )
}

/**
 * Shows its children only during one step, such as a row of buttons.
 *
 * @param props - Step props.
 * @param props.name - The step.
 * @param props.children - What it shows.
 */
function Step({ name, children }: { name: PasskeyCreateStep['name']; children: ReactNode }) {
  return useCreate().step.name === name ? children : null
}

/** Why a code is sent, in the address step. */
function Intro() {
  const { step, signup, labels } = useCreate()
  if (step.name !== 'address') return null
  return <p className='m-0 text-sm opacity-80'>{signup === 'closed' ? labels.create.introClosed : labels.create.intro}</p>
}

/** The email or phone field, which remembers the last address used in this browser. */
function Address() {
  const { step, labels } = useCreate()
  if (step.name !== 'address') return null
  return (
    <FieldWidget
      name='address'
      label={labels.create.address}
      description={labels.create.addressHelp}
      overrides={{ propsControl: { required: true, autoComplete: 'username', placeholder: labels.create.addressPlaceholder } }}
      data-key={deviceStorageKey}
      data-attr='address'
    />
  )
}

/**
 * The button that sends the code.
 *
 * @param props - Send props.
 * @param props.children - What it shows; the labels' `create.send` unless given.
 */
function Send({ children }: { children?: Button.Props['children'] }) {
  const { step, pendingFor, labels } = useCreate()
  if (step.name !== 'address') return null
  return (
    <ButtonIcon
      data-variant='primary'
      type='submit'
      pending={pendingFor('send')}
    >
      {children ?? labels.create.send}
    </ButtonIcon>
  )
}

/** Where the code went and when it expires, in the code step. */
function CodeSent() {
  const { step, labels } = useCreate()
  if (step.name !== 'code') return null
  return (
    <p className='m-0 text-sm opacity-80'>
      {labels.create.codeSent({ address: step.address, length: passkeyCodeLength, expiresAt: new Date(step.expiresAt) })}
    </p>
  )
}

/** The code's digits. */
function Code() {
  if (useCreate().step.name !== 'code') return null
  return (
    <OTPFieldWidget
      name='code'
      length={passkeyCodeLength}
      required
      autoComplete='one-time-code'
    />
  )
}

/** The optional name of a new account; hidden while sign-up is closed. */
function DisplayName() {
  const { step, signup, labels } = useCreate()
  if (step.name !== 'code' || signup === 'closed') return null
  return (
    <FieldWidget
      name='displayName'
      label={labels.create.displayName}
      description={labels.create.displayNameHelp}
      overrides={{ propsControl: { maxLength: 60, autoComplete: 'name' } }}
    />
  )
}

/** The optional name of the passkey. */
function Label() {
  const { step, labels } = useCreate()
  if (step.name !== 'code') return null
  return (
    <FieldWidget
      name='label'
      label={labels.create.label}
      description={labels.create.labelHelp}
      overrides={{ propsControl: { maxLength: 60 } }}
    />
  )
}

/** The button that confirms the code, and has the device create the passkey. */
function Confirm() {
  const { step, pendingFor, labels } = useCreate()
  if (step.name !== 'code') return null
  return (
    <ButtonIcon
      data-variant='primary'
      type='submit'
      pending={pendingFor('confirm')}
    >
      {labels.create.confirm}
    </ButtonIcon>
  )
}

/** The button that sends a new code. */
function Resend() {
  const { step, resend, pendingFor, labels } = useCreate()
  if (step.name !== 'code') return null
  return (
    <ButtonIcon
      pending={pendingFor('resend')}
      onClick={() => void resend()}
    >
      {labels.create.resend}
    </ButtonIcon>
  )
}

/** The button that goes back to the address. */
function StartOver() {
  const { step, startOver, labels } = useCreate()
  if (step.name !== 'code') return null
  return <Button onClick={startOver}>{labels.create.startOver}</Button>
}

/** What was created, once it is. */
function Created() {
  const { step, labels } = useCreate()
  if (step.name !== 'created') return null
  return <p className='m-0'>{step.outcome === 'signed-up' ? labels.create.signedUp(step.passkey) : labels.create.added(step.passkey)}</p>
}

/** The button that starts again, once a passkey is created. */
function Another() {
  const { step, startOver, labels } = useCreate()
  if (step.name !== 'created') return null
  return <Button onClick={startOver}>{labels.create.another}</Button>
}

/** Why the last request failed. */
function CreateError() {
  return <PasskeyAlert error={useCreate().error} />
}

/**
 * A form that creates a passkey, in place on the page: it sends a one-time code to an email or phone number, and once
 * the code is typed, the device creates the passkey. For a new address that signs up, with an optional name for the
 * account; for an existing account it adds a passkey for this device. Either way it signs in. It asks the server
 * whether sign-up is open, and words itself for adding a passkey when it is not. Its parts, such as
 * `PasskeyCreate.Address`, build the same form in another layout inside `PasskeyCreate.Root`.
 *
 * @param props - Create props.
 */
function PasskeyCreateForm({ children, legend, ...options }: PasskeyCreateProps) {
  return (
    <Root
      legend={legend}
      {...options}
    >
      <Intro />
      <Address />
      <Send>{children}</Send>
      <CodeSent />
      <Code />
      <DisplayName />
      <Label />
      <Step name='code'>
        <div className='flex flex-wrap gap-2'>
          <Confirm />
          <Resend />
          <StartOver />
        </div>
      </Step>
      <Created />
      <Another />
      <CreateError />
    </Root>
  )
}

export const PasskeyCreate = Object.assign(PasskeyCreateForm, {
  Root,
  Step,
  Intro,
  Address,
  Send,
  CodeSent,
  Code,
  DisplayName,
  Label,
  Confirm,
  Resend,
  StartOver,
  Created,
  Another,
  Error: CreateError,
})

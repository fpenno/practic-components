import { Button, Fieldset } from '@practic/bui'
import { ButtonIcon } from '@practic/bui/widgets'
import { createContext, use, type ReactNode } from 'react'
import { PasskeyAlert } from './passkey-alert'
import { usePasskeyContinue, type UsePasskeyContinueOptions } from '@/components/passkey/use-passkey-continue'

export type PasskeyContinueRootProps = UsePasskeyContinueOptions & {
  /** Title of the section; the labels' `continue.legend` unless given. */
  legend?: Fieldset.Legend.Props['children']
  /** The parts, in the layout wanted. */
  children: ReactNode
}

export type PasskeyContinueProps = UsePasskeyContinueOptions &
  Pick<PasskeyContinueRootProps, 'legend'> & {
    /** What the button that lets the device pick a passkey shows; the labels' `continue.pick` unless given. */
    children?: Button.Props['children']
  }

const ContinueContext = createContext<ReturnType<typeof usePasskeyContinue> | null>(null)

/** The section's state, for the parts inside `PasskeyContinue.Root`. */
function useContinue() {
  const state = use(ContinueContext)
  if (!state) throw new Error('PasskeyContinue parts belong inside PasskeyContinue.Root.')
  return state
}

/**
 * The section that holds the parts and signs in.
 *
 * @param props - Root props.
 */
function Root({ legend, children, ...options }: PasskeyContinueRootProps) {
  const state = usePasskeyContinue(options)
  return (
    <ContinueContext value={state}>
      <Fieldset.Root
        className='items-start'
        disabled={state.pending}
      >
        <Fieldset.Legend>{legend ?? state.labels.continue.legend}</Fieldset.Legend>
        {children}
      </Fieldset.Root>
    </ContinueContext>
  )
}

/** What signing in asks of the user. */
function Intro() {
  const { passkeys, labels } = useContinue()
  return <p className='m-0 text-sm opacity-80'>{labels.continue.intro(passkeys.length)}</p>
}

/** The passkeys used in this browser, each signing in with that exact passkey, and forgotten on request. */
function Passkeys() {
  const { passkeys, signIn, forget, pendingFor, labels } = useContinue()
  if (passkeys.length === 0) return null
  return (
    <ul
      aria-label={labels.continue.passkeys}
      className='m-0 grid list-none gap-2 self-stretch p-0'
    >
      {passkeys.map((passkey) => (
        <li
          key={passkey.id}
          className='flex items-center gap-2'
        >
          <ButtonIcon
            className='grid flex-1 justify-items-start text-start'
            pending={pendingFor(passkey)}
            onClick={() => void signIn(passkey)}
          >
            <span className='font-semibold'>{passkey.label}</span>
            <span className='text-xs opacity-80'>{labels.continue.details(passkey)}</span>
          </ButtonIcon>
          <Button
            aria-label={labels.continue.forgetLabel(passkey)}
            onClick={() => forget(passkey.id)}
          >
            {labels.continue.forget}
          </Button>
        </li>
      ))}
    </ul>
  )
}

/**
 * The button that lets the device's picker choose any passkey, including one on a phone nearby.
 *
 * @param props - Pick props.
 * @param props.children - What it shows; the labels' `continue.pick` unless given.
 */
function Pick({ children }: { children?: Button.Props['children'] }) {
  const { signIn, pendingFor, labels } = useContinue()
  return (
    <ButtonIcon
      data-variant='primary'
      pending={pendingFor()}
      onClick={() => void signIn()}
    >
      {children ?? labels.continue.pick}
    </ButtonIcon>
  )
}

/** Why the last sign-in failed. */
function ContinueError() {
  return <PasskeyAlert error={useContinue().error} />
}

/**
 * Signs in with a passkey, in place on the page. Browsers cannot list the passkeys a device holds, so it lists the
 * passkeys used in this browser, most recent first, each signing in with that exact passkey, and its button lets the
 * device's own picker choose any other, including one on a phone nearby. Its parts build the same section in another
 * layout inside `PasskeyContinue.Root`.
 *
 * @param props - Continue props.
 */
function PasskeyContinueSection({ children, legend, ...options }: PasskeyContinueProps) {
  return (
    <Root
      legend={legend}
      {...options}
    >
      <Intro />
      <Passkeys />
      <Pick>{children}</Pick>
      <ContinueError />
    </Root>
  )
}

export const PasskeyContinue = Object.assign(PasskeyContinueSection, { Root, Intro, Passkeys, Pick, Error: ContinueError })

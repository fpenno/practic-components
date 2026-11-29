import { Fieldset } from '@practic/bui'
import { ButtonIcon, FieldWidget, type ButtonIconProps } from '@practic/bui/widgets'
import { createContext, use, type FormEvent, type ReactNode } from 'react'
import { PasskeyAlert } from './passkey-alert'
import { usePasskeyProfile, type UsePasskeyProfileOptions } from '@/components/passkey/use-passkey-profile'

export type PasskeyProfileRootProps = UsePasskeyProfileOptions & {
  /** Title of the form; the labels' `profile.legend` unless given. */
  legend?: Fieldset.Legend.Props['children']
  /** The parts, in the layout wanted. */
  children: ReactNode
}

export type PasskeyProfileProps = UsePasskeyProfileOptions & Pick<PasskeyProfileRootProps, 'legend'>

type ProfileState = ReturnType<typeof usePasskeyProfile> & { passkey: NonNullable<ReturnType<typeof usePasskeyProfile>['passkey']> }

const ProfileContext = createContext<ProfileState | null>(null)

/** The form's state, for the parts inside `PasskeyProfile.Root`. */
function useProfile() {
  const state = use(ProfileContext)
  if (!state) throw new Error('PasskeyProfile parts belong inside PasskeyProfile.Root.')
  return state
}

/**
 * The form that holds the parts and saves the name; it shows nothing while signed out.
 *
 * @param props - Root props.
 */
function Root({ legend, children, ...options }: PasskeyProfileRootProps) {
  const profile = usePasskeyProfile(options)
  const { passkey } = profile
  if (!passkey) return null
  const title = legend ?? profile.labels.profile.legend

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('displayName')
    void profile.save(typeof value === 'string' && value.trim() ? value.trim() : null)
  }

  return (
    <ProfileContext value={{ ...profile, passkey }}>
      <form
        aria-label={typeof title === 'string' ? title : undefined}
        onSubmit={handleSubmit}
      >
        <Fieldset.Root
          className='items-start'
          disabled={profile.pending}
        >
          <Fieldset.Legend>{title}</Fieldset.Legend>
          {children}
        </Fieldset.Root>
      </form>
    </ProfileContext>
  )
}

/** The account's name; empty shows its address. */
function Name() {
  const { passkey, labels } = useProfile()
  return (
    <FieldWidget
      // remounted with the saved name, so the field shows what the server holds
      key={passkey.displayName}
      name='displayName'
      label={labels.profile.name}
      description={labels.profile.nameHelp(passkey.address)}
      initialValue={passkey.displayName === passkey.address ? '' : passkey.displayName}
      overrides={{ propsControl: { maxLength: 60, autoComplete: 'name' } }}
    />
  )
}

/**
 * The button that saves the name.
 *
 * @param props - Save props.
 * @param props.children - What it shows; the labels' `profile.save` unless given.
 */
function Save({ children }: { children?: ButtonIconProps['children'] }) {
  const { labels, pending } = useProfile()
  return (
    <ButtonIcon
      data-variant='primary'
      type='submit'
      pending={pending}
    >
      {children ?? labels.profile.save}
    </ButtonIcon>
  )
}

/** Why the last save failed. */
function ProfileError() {
  return <PasskeyAlert error={useProfile().error} />
}

/**
 * A form that changes the signed-in account's name, through its session; an empty name shows the address again. It
 * shows nothing while signed out. Its parts build the same form in another layout inside `PasskeyProfile.Root`.
 *
 * @param props - Profile props.
 */
function PasskeyProfileForm({ legend, ...options }: PasskeyProfileProps) {
  return (
    <Root
      legend={legend}
      {...options}
    >
      <Name />
      <Save />
      <ProfileError />
    </Root>
  )
}

export const PasskeyProfile = Object.assign(PasskeyProfileForm, { Root, Name, Save, Error: ProfileError })

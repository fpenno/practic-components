import type { PasskeyClient } from '@/lib/passkey-client'
import type { UsePasskeyListOptions } from '@/components/passkey/use-passkey-list'
import { Fieldset, Input } from '@practic/bui'
import { useConfirm } from '@practic/bui/app'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@practic/bui/lib'
import { ButtonIcon, type ButtonIconProps } from '@practic/bui/widgets'
import { createContext, use, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { PasskeyAlert } from './passkey-alert'
import { usePasskeyList } from '@/components/passkey/use-passkey-list'

export type PasskeyListRootProps = {
  /** Title of the section; the labels' `list.legend` unless given. */
  legend?: Fieldset.Legend.Props['children']
  /** The endpoint and app; the default app at `/api/passkey` unless given. */
  client?: PasskeyClient
  /** Texts that replace its English ones, from `list` and `errors`. */
  labels?: UsePasskeyListOptions['labels']
  /** Props for the section's fieldset and its legend, applied after its own. */
  overrides?: WidgetOverrides<{ Fieldset: Fieldset.Root.Props; Legend: Fieldset.Legend.Props }>
  /** The parts, in the layout wanted. */
  children: ReactNode
}

/** Props for the elements `PasskeyList.Items` renders for each passkey, applied after its own (bui's `WidgetOverrides`). */
export type PasskeyListItemsOverrides = WidgetOverrides<{
  List: ComponentProps<'ul'>
  Item: ComponentProps<'form'>
  Rename: ButtonIconProps
  Name: Input.Props
  Details: ComponentProps<'span'>
  Remove: ButtonIconProps
}>

export type PasskeyListProps = Omit<PasskeyListRootProps, 'children'>

type ListState = ReturnType<typeof usePasskeyList> & { confirm: ReturnType<typeof useConfirm>[0] }

const ListContext = createContext<ListState | null>(null)

/** The section's state, for the parts inside `PasskeyList.Root`. */
function useList() {
  const state = use(ListContext)
  if (!state) throw new Error('PasskeyList parts belong inside PasskeyList.Root.')
  return state
}

/**
 * The section that holds the parts and reads the passkeys; it shows nothing while signed out.
 *
 * @param props - Root props.
 */
function Root({ legend, client, labels, overrides = {}, children }: PasskeyListRootProps) {
  const list = usePasskeyList({ client, labels })
  const [confirm, confirmDialog] = useConfirm()
  if (!list.signedInWith) return null
  return (
    <ListContext value={{ ...list, confirm }}>
      <Fieldset.Root
        {...widgetOverrideNoChildren<Fieldset.Root.Props>({ className: 'items-start', disabled: list.pending }, overrides.propsFieldset)}
      >
        <Fieldset.Legend {...widgetOverrideNoChildren<Fieldset.Legend.Props>({}, overrides.propsLegend)}>
          {legend ?? list.labels.list.legend}
        </Fieldset.Legend>
        {children}
      </Fieldset.Root>
      {confirmDialog}
    </ListContext>
  )
}

/**
 * Each passkey: its name, renamed in place, what it is, and a button below them that removes it after asking.
 *
 * @param props - Items props.
 * @param props.overrides - Props for the list, and each passkey's form, rename button, name field, details and remove
 *   button.
 */
function Items({ overrides = {} }: { overrides?: PasskeyListItemsOverrides }) {
  const { passkeys, labels } = useList()

  return (
    <ul
      {...widgetOverrideNoChildren<ComponentProps<'ul'>>(
        { 'aria-label': labels.list.passkeys, className: 'm-0 grid list-none gap-4 self-stretch p-0' },
        overrides.propsList,
      )}
    >
      {passkeys.map((passkey) => (
        <li key={passkey.id}>
          <Item
            passkey={passkey}
            overrides={overrides}
          />
        </li>
      ))}
    </ul>
  )
}

/** A pencil, which marks a name that turns into a field when pressed. */
const pencil = (
  <svg
    width='0.875em'
    height='0.875em'
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
    aria-hidden
  >
    <path d='M12 20h9' />
    <path d='M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z' />
  </svg>
)

/**
 * One passkey. Pressed, its name turns into a field: Enter, or leaving the field, saves a changed name, Escape keeps
 * the old one, and focus returns to the name either way. Below the name, what the passkey is, then its Remove button,
 * on a row of its own.
 *
 * @param props - Item props.
 * @param props.passkey - The passkey shown.
 * @param props.overrides - Props for its form, rename button, name field, details and remove button.
 */
function Item({ passkey, overrides }: { passkey: ListState['passkeys'][number]; overrides: PasskeyListItemsOverrides }) {
  const { propsItem, propsRename, propsName, propsDetails, propsRemove } = overrides
  const { signedInWith, rename, remove, pendingFor, confirm, labels } = useList()
  const [editing, setEditing] = useState(false)
  // whether an edit is open: Enter and Escape close it, and the field's blur as it unmounts must not close it again
  const openRef = useRef(false)
  // set as an edit closes, so the name takes focus back once it mounts again
  const refocusRef = useRef(false)

  const start = () => {
    openRef.current = true
    setEditing(true)
  }

  const finish = (label?: string) => {
    if (!openRef.current) return
    openRef.current = false
    refocusRef.current = true
    setEditing(false)
    const next = label?.trim()
    if (next && next !== passkey.label) void rename(passkey.id, next)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('label')
    finish(typeof value === 'string' ? value : undefined)
  }

  const details = labels.list.details({ ...passkey, createdAt: new Date(passkey.createdAt), current: passkey.id === signedInWith })

  return (
    <form
      onSubmit={handleSubmit}
      {...widgetOverrideNoChildren<ComponentProps<'form'>>(
        { 'aria-label': labels.list.passkey(passkey.label), className: 'grid justify-items-start gap-2' },
        propsItem,
      )}
    >
      <span className='grid w-full max-w-sm gap-0.5'>
        {editing ? (
          <Input
            name='label'
            aria-label={labels.list.name}
            defaultValue={passkey.label}
            maxLength={60}
            required
            // the member asked to edit the name, so the field takes focus with its text selected
            autoFocus
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => {
              if (event.key === 'Escape') finish()
            }}
            onBlur={(event) => finish(event.currentTarget.value)}
            {...widgetOverride<Input.Props>({ className: 'w-full font-semibold' }, propsName)}
          />
        ) : (
          <ButtonIcon
            ref={(element) => {
              if (!element || !refocusRef.current) return
              refocusRef.current = false
              element.focus()
            }}
            aria-label={labels.list.rename(passkey.label)}
            pending={pendingFor(passkey.id, 'rename')}
            icon={pencil}
            onClick={start}
            // quiet until hovered or focused: the name reads as text, and the pencil says it can change
            {...widgetOverrideNoChildren<ButtonIconProps>(
              { className: '-mx-2 border-transparent px-2 font-semibold hover:border-(--border) focus-visible:border-(--border)' },
              propsRename,
            )}
          >
            {passkey.label}
          </ButtonIcon>
        )}
        <span {...widgetOverrideNoChildren<ComponentProps<'span'>>({ className: 'text-sm opacity-80' }, propsDetails)}>
          {editing ? labels.list.editHint : details}
        </span>
      </span>
      <ButtonIcon
        data-variant='danger'
        pending={pendingFor(passkey.id, 'remove')}
        onClick={() =>
          void confirm({
            title: labels.list.removeTitle(passkey.label),
            description: labels.list.removeDescription,
            confirmLabel: labels.list.remove,
            confirmVariant: 'danger',
          }).then((confirmed) => (confirmed ? remove(passkey.id) : undefined))
        }
        {...widgetOverrideNoChildren<ButtonIconProps>({}, propsRemove)}
      >
        {labels.list.remove}
      </ButtonIcon>
    </form>
  )
}

/** Why the last change failed, such as removing the last passkey. */
function ListError() {
  return <PasskeyAlert error={useList().error} />
}

/**
 * The signed-in account's passkeys, each renamed in place or removed after asking; the server keeps an account's last
 * one. It shows nothing while signed out. Its parts build the same section in another layout inside
 * `PasskeyList.Root`.
 *
 * @param props - List props.
 */
function PasskeyListSection(props: PasskeyListProps) {
  return (
    <Root {...props}>
      <Items />
      <ListError />
    </Root>
  )
}

export const PasskeyList = Object.assign(PasskeyListSection, { Root, Items, Error: ListError })

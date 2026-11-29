import { passkeyErrorMessage, type PasskeyClient } from '@/lib/passkey-client'
import type { PasskeyLabels, PasskeyLabelsInput } from '@/lib/passkey-labels'
import { passkeyLabelsResolve } from '@/lib/passkey-labels-resolve'
import type { PasskeyResponses, PasskeySessionInfo } from '@/protocol/actions'
import type { PasskeyAccessEntry, PasskeyAccount, PasskeySettings } from '@/protocol/records'
import { Button, Fieldset, Select, Toast } from '@practic/bui'
import { useConfirm } from '@practic/bui/app'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@practic/bui/lib'
import {
  FieldWidget,
  LoadingStatus,
  SelectWidget,
  ToastWidget,
  type CtrlSelectOptionItem,
  type LoadingStatusProps,
  type SelectWidgetRootProps,
  type ToastWidgetProps,
} from '@practic/bui/widgets'
import { createContext, use, useEffect, useState, type ComponentProps, type FormEvent, type ReactNode } from 'react'
import { passkeySessionStore } from '@/components/passkey/session-store'
import { passkeyDefaultClient, usePasskeyAction } from '@/components/passkey/use-passkey-action'
import { PasskeyAlert } from './passkey-alert'
import { usePasskeySession } from '@/components/passkey/use-passkey-session'

export type PasskeyAdminRootProps = {
  /** Accessible name of the admin area; the labels' `admin.label` unless given. */
  label?: string
  /** The endpoint and app; the default app at `/api/passkey` unless given. */
  client?: PasskeyClient
  /** Texts that replace its English ones, from `admin` and `errors`. */
  labels?: PasskeyLabelsInput<'admin' | 'errors'>
  /** Props for the elements the admin area renders around its parts, applied after its own. */
  overrides?: PasskeyAdminRootOverrides
  /** The parts, in the layout wanted. */
  children: ReactNode
}

/**
 * Props for each element `PasskeyAdmin.Root` renders, spread after its own so they win; a `className` adds to its own
 * (bui's `WidgetOverrides`). Their content stays the area's: children are not taken, and the texts come from `labels`.
 * The area's `section`; the status shown while the session and settings load; the refusal shown to an account that
 * does not administer the app; the toasts that confirm each change; and the state the parts share, whose fields given
 * replace the area's own.
 */
export type PasskeyAdminRootOverrides = WidgetOverrides<{
  Section: ComponentProps<'section'>
  LoadingStatus: LoadingStatusProps
  PasskeyAlert: Omit<ComponentProps<typeof PasskeyAlert>, 'error'>
  ToastWidget: ToastWidgetProps
  AdminContext: { value?: Partial<PasskeyAdminState> }
}>

export type PasskeyAdminProps = Omit<PasskeyAdminRootProps, 'children'>

/** Props for the elements `PasskeyAdmin.Settings` renders, applied after its own (bui's `WidgetOverrides`). */
export type PasskeyAdminSettingsOverrides = WidgetOverrides<{
  Form: ComponentProps<'form'>
  Fieldset: Fieldset.Root.Props
  Legend: Fieldset.Legend.Props
  Sessions: ComponentProps<'div'>
  Save: Button.Props
}>

/** Props for the elements `PasskeyAdmin.Access` renders, applied after its own (bui's `WidgetOverrides`). */
export type PasskeyAdminAccessOverrides = WidgetOverrides<{
  Fieldset: Fieldset.Root.Props
  Legend: Fieldset.Legend.Props
  Empty: ComponentProps<'p'>
  List: ComponentProps<'ul'>
  Entry: ComponentProps<'li'>
  Remove: Button.Props
  AddForm: ComponentProps<'form'>
  Add: Button.Props
}>

/** Props for the elements `PasskeyAdmin.Account` renders, applied after its own (bui's `WidgetOverrides`). */
export type PasskeyAdminAccountOverrides = WidgetOverrides<{
  Loading: LoadingStatusProps
  Fieldset: Fieldset.Root.Props
  Legend: Fieldset.Legend.Props
  Summary: ComponentProps<'p'>
  List: ComponentProps<'ul'>
  Passkey: ComponentProps<'li'>
  RemovePasskey: Button.Props
  Actions: ComponentProps<'div'>
  Disable: Button.Props
  EndSessions: Button.Props
  Delete: Button.Props
  Refresh: Button.Props
}>

/** What the admin area shares with its parts. */
export type PasskeyAdminState = {
  client: PasskeyClient
  /** The texts shown: those given, over the English ones. */
  labels: Pick<PasskeyLabels, 'admin' | 'errors'>
  /** The admin's own session, so changes to their own account warn that they sign out. */
  session: PasskeySessionInfo
  settings: PasskeySettings
  setSettings: (settings: PasskeySettings) => void
  /** Whether the server's `isAdmin` decides who administers, so the `admins` setting is neither shown nor sent. */
  adminsByHost: PasskeyResponses['admin-settings-get']['adminsByHost']
  confirm: ReturnType<typeof useConfirm>[0]
}

const AdminContext = createContext<PasskeyAdminState | null>(null)

/** The admin area's state, for the parts inside `PasskeyAdmin.Root`. */
function useAdmin() {
  const state = use(AdminContext)
  if (!state) throw new Error('PasskeyAdmin parts belong inside PasskeyAdmin.Root.')
  return state
}

/**
 * Run the admin area's changes: each one confirmed in a toast once the server made it, and its failure shown in a toast
 * as well as below its part, so every button answers visibly.
 */
function useAdminAction() {
  const { client, labels } = useAdmin()
  const action = usePasskeyAction(labels.errors, client)
  const toasts = Toast.useToastManager()

  /**
   * Run a change and tell how it went.
   *
   * @param change - The change; it resolves to the words that confirm it.
   */
  const run = async (change: () => Promise<string>) => {
    let done = ''
    const failed = await action.run(async () => {
      done = await change()
    })
    toasts.add(failed ? { title: failed, type: 'error' } : { title: done })
  }

  return { pending: action.pending, error: action.error, run }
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

const signups = ['open', 'invited', 'closed'] as const satisfies readonly PasskeySettings['signup'][]
const rules = ['allowed', 'denied'] as const satisfies readonly PasskeyAccessEntry['rule'][]

/**
 * Narrow a select's submitted value to one of its values.
 *
 * @param values - The select's values.
 * @param value - Submitted value.
 */
const chosen = <T extends string>(values: readonly T[], value: string) => values.find((item) => item === value)

/**
 * The admin area: shown only to a signed-in account the app's `admins` setting covers, and to others as a refusal.
 *
 * @param props - Root props.
 */
function Root({ label, client = passkeyDefaultClient, labels: given, overrides = {}, children }: PasskeyAdminRootProps) {
  const { propsSection = {}, propsLoadingStatus = {}, propsPasskeyAlert = {}, propsToastWidget = {}, propsAdminContext = {} } = overrides
  const labels = passkeyLabelsResolve(given)
  const { state, session } = usePasskeySession({ client, labels: given })
  const [settings, setSettings] = useState<PasskeySettings | null>(null)
  const [adminsByHost, setAdminsByHost] = useState(false)
  // kept as thrown, and worded when shown, so the labels apply as they are then
  const [refusal, setRefusal] = useState<Error | null>(null)
  const [confirm, confirmDialog] = useConfirm()
  const signedIn = session?.passkey.address

  useEffect(() => {
    if (!signedIn) return
    let active = true
    // reading the settings tells whether this account administers the app
    client.admin
      .settingsGet()
      .then((answer) => {
        if (!active) return
        setSettings(answer.settings)
        setAdminsByHost(answer.adminsByHost)
        setRefusal(null)
      })
      .catch((caught: Error) => {
        if (active) setRefusal(caught)
      })
    return () => {
      active = false
    }
  }, [client, signedIn])

  if (state.status === 'signed-out') return null
  return (
    <section
      {...widgetOverride<ComponentProps<'section'>>(
        { 'aria-label': label ?? labels.admin.label, 'aria-busy': !session || (!settings && !refusal), className: 'grid gap-6' },
        propsSection,
      )}
    >
      {!session || (!settings && !refusal) ? (
        <LoadingStatus {...widgetOverrideNoChildren<LoadingStatusProps>({ className: 'text-sm opacity-80' }, propsLoadingStatus)}>
          {labels.admin.loading}
        </LoadingStatus>
      ) : refusal ? (
        <PasskeyAlert
          {...widgetOverride<ComponentProps<typeof PasskeyAlert>>({ error: passkeyErrorMessage(refusal, labels.errors) }, propsPasskeyAlert)}
        />
      ) : (
        settings && (
          <ToastWidget {...widgetOverrideNoChildren<ToastWidgetProps>({ labels: { dismiss: labels.admin.dismiss } }, propsToastWidget)}>
            <AdminContext value={{ client, labels, session, settings, setSettings, adminsByHost, confirm, ...propsAdminContext.value }}>
              {children}
            </AdminContext>
          </ToastWidget>
        )
      )}
      {confirmDialog}
    </section>
  )
}

/**
 * Who may sign up, who administers the app, and how long sessions last. When the server's `isAdmin` decides who
 * administers, the `admins` setting would change nothing, so it is neither shown nor sent.
 *
 * @param props - Settings props.
 * @param props.overrides - Props for the form, its fieldset and legend, the row of session limits and the save button.
 */
function Settings({ overrides = {} }: { overrides?: PasskeyAdminSettingsOverrides }) {
  const { propsForm, propsFieldset, propsLegend, propsSessions, propsSave } = overrides
  const { client, labels, settings, setSettings, adminsByHost } = useAdmin()
  const { pending, error, run } = useAdminAction()
  const signupLabels = { open: labels.admin.signupOpen, invited: labels.admin.signupInvited, closed: labels.admin.signupClosed }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const changes = {
      signup: chosen(signups, formText(event, 'signup')) ?? settings.signup,
      // left out, rather than sent empty, when hidden: the stored setting stays as it is
      ...(!adminsByHost && {
        admins: formText(event, 'admins')
          .split(',')
          .map((pattern) => pattern.trim())
          .filter(Boolean),
      }),
      session: { lifetimeHours: Number(formText(event, 'lifetimeHours')), idleHours: Number(formText(event, 'idleHours')) },
    }
    void run(async () => {
      setSettings((await client.admin.settingsSet({ settings: changes })).settings)
      return labels.admin.settingsSaved
    })
  }

  return (
    <form
      aria-label={labels.admin.settings}
      onSubmit={handleSubmit}
      {...widgetOverrideNoChildren<ComponentProps<'form'>>({}, propsForm)}
    >
      <Fieldset.Root
        // remounted with what the server holds after each save
        key={JSON.stringify(settings)}
        {...widgetOverrideNoChildren<Fieldset.Root.Props>({ className: 'items-start', disabled: pending }, propsFieldset)}
      >
        <Fieldset.Legend {...widgetOverrideNoChildren<Fieldset.Legend.Props>({}, propsLegend)}>{labels.admin.settings}</Fieldset.Legend>
        <AdminSelect
          name='signup'
          label={labels.admin.signup}
          options={signups.map((value) => ({ value, label: signupLabels[value] }))}
          initialValue={settings.signup}
        />
        {!adminsByHost && (
          <FieldWidget
            name='admins'
            label={labels.admin.admins}
            description={labels.admin.adminsHelp}
            initialValue={settings.admins.join(', ')}
          />
        )}
        <div {...widgetOverrideNoChildren<ComponentProps<'div'>>({ className: 'flex flex-wrap gap-2' }, propsSessions)}>
          <FieldWidget
            name='lifetimeHours'
            label={labels.admin.lifetimeHours}
            initialValue={String(settings.session.lifetimeHours)}
            overrides={{ propsControl: { type: 'number', min: 1, required: true } }}
          />
          <FieldWidget
            name='idleHours'
            label={labels.admin.idleHours}
            initialValue={String(settings.session.idleHours)}
            overrides={{ propsControl: { type: 'number', min: 1, required: true } }}
          />
        </div>
        <Button
          type='submit'
          data-variant='primary'
          {...widgetOverrideNoChildren<Button.Props>({}, propsSave)}
        >
          {labels.admin.saveSettings}
        </Button>
        <PasskeyAlert error={error} />
      </Fieldset.Root>
    </form>
  )
}

/**
 * The allowed and denied addresses and domains, each removed on its own, and a form that adds one.
 *
 * @param props - Access props.
 * @param props.overrides - Props for the fieldset and legend, the empty note, the list, each entry and its remove
 *   button, and the form that adds one with its button.
 */
function Access({ overrides = {} }: { overrides?: PasskeyAdminAccessOverrides }) {
  const { propsFieldset, propsLegend, propsEmpty, propsList, propsEntry, propsRemove, propsAddForm, propsAdd } = overrides
  const { client, labels, confirm } = useAdmin()
  const [entries, setEntries] = useState<PasskeyAccessEntry[]>([])
  const { pending, error, run } = useAdminAction()

  useEffect(() => {
    let active = true
    client.admin
      .accessList()
      .then((answer) => {
        if (active) setEntries(answer.entries)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [client])

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const pattern = formText(event, 'pattern')
    const rule = chosen(rules, formText(event, 'rule')) ?? 'allowed'
    void run(async () => {
      const { entry } = await client.admin.accessSet({ pattern, rule })
      setEntries((list) => [...list.filter((item) => item.pattern !== entry.pattern), entry])
      form.reset()
      return labels.admin.entrySet(entry)
    })
  }

  const remove = (pattern: string) =>
    void confirm({
      title: `${labels.admin.removeEntry(pattern)}?`,
      confirmLabel: labels.admin.remove,
      confirmVariant: 'danger',
    }).then((confirmed) =>
      confirmed
        ? run(async () => {
            await client.admin.accessRemove({ pattern })
            setEntries((list) => list.filter((item) => item.pattern !== pattern))
            return labels.admin.entryRemoved(pattern)
          })
        : undefined,
    )

  return (
    <Fieldset.Root {...widgetOverrideNoChildren<Fieldset.Root.Props>({ className: 'items-start', disabled: pending }, propsFieldset)}>
      <Fieldset.Legend {...widgetOverrideNoChildren<Fieldset.Legend.Props>({}, propsLegend)}>{labels.admin.access}</Fieldset.Legend>
      {entries.length === 0 ? (
        <p {...widgetOverrideNoChildren<ComponentProps<'p'>>({ className: 'm-0 text-sm opacity-80' }, propsEmpty)}>{labels.admin.accessEmpty}</p>
      ) : (
        <ul
          {...widgetOverrideNoChildren<ComponentProps<'ul'>>(
            { 'aria-label': labels.admin.accessEntries, className: 'm-0 grid list-none gap-4 p-0' },
            propsList,
          )}
        >
          {entries.map(({ pattern, rule }) => (
            <li
              key={pattern}
              // the entry, then its action on a row of its own
              {...widgetOverrideNoChildren<ComponentProps<'li'>>({ className: 'grid justify-items-start gap-2' }, propsEntry)}
            >
              <span>
                <code>{pattern}</code> {labels.admin.accessRule(rule)}
              </span>
              <Button
                data-variant='danger'
                aria-label={labels.admin.removeEntry(pattern)}
                onClick={() => remove(pattern)}
                {...widgetOverrideNoChildren<Button.Props>({}, propsRemove)}
              >
                {labels.admin.remove}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form
        onSubmit={handleAdd}
        {...widgetOverrideNoChildren<ComponentProps<'form'>>(
          { 'aria-label': labels.admin.add, className: 'flex flex-wrap items-end gap-2' },
          propsAddForm,
        )}
      >
        <FieldWidget
          name='pattern'
          label={labels.admin.pattern}
          description={labels.admin.patternHelp}
          overrides={{ propsControl: { required: true } }}
        />
        <AdminSelect
          name='rule'
          label={labels.admin.rule}
          options={rules.map((value) => ({ value, label: labels.admin.accessRule(value) }))}
          initialValue='allowed'
        />
        <Button
          type='submit'
          data-variant='primary'
          {...widgetOverrideNoChildren<Button.Props>({}, propsAdd)}
        >
          {labels.admin.add}
        </Button>
      </form>
      <PasskeyAlert error={error} />
    </Fieldset.Root>
  )
}

export type PasskeyAdminAccountProps = {
  /** Address of the account. */
  address: string
  /** Called with the account after a change, or `null` once it is deleted, so whatever lists it can follow. */
  onChanged?: (account: PasskeyAccount | null) => void
  /** Props for the elements it renders, such as its row of actions, applied after its own. */
  overrides?: PasskeyAdminAccountOverrides
}

/** Props for the elements `PasskeyAdmin.Accounts` renders, applied after its own (bui's `WidgetOverrides`). */
export type PasskeyAdminAccountsOverrides = WidgetOverrides<{
  Layout: ComponentProps<'div'>
  Fieldset: Fieldset.Root.Props
  Legend: Fieldset.Legend.Props
  Empty: ComponentProps<'p'>
  List: ComponentProps<'ul'>
  Row: Button.Props
  More: Button.Props
  Account: Pick<PasskeyAdminAccountProps, 'overrides'>
}>

/**
 * One account's passkeys and sessions, with what an admin may do to it: the detail `Accounts` opens, and a part of its
 * own for an app that lists its accounts itself.
 *
 * @param props - Account props.
 */
function Account({ address, onChanged, overrides = {} }: PasskeyAdminAccountProps) {
  const {
    propsLoading,
    propsFieldset,
    propsLegend,
    propsSummary,
    propsList,
    propsPasskey,
    propsRemovePasskey,
    propsActions,
    propsDisable,
    propsEndSessions,
    propsDelete,
    propsRefresh,
  } = overrides
  const { client, labels, session, confirm } = useAdmin()
  const [detail, setDetail] = useState<PasskeyResponses['admin-account-get'] | null>(null)
  const { pending, error, run } = useAdminAction()
  const own = address === session.passkey.address

  useEffect(() => {
    let active = true
    client.admin
      .accountGet({ address })
      .then((answer) => {
        if (active) setDetail(answer)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [client, address])

  if (!detail)
    return error ? (
      <PasskeyAlert error={error} />
    ) : (
      <LoadingStatus {...widgetOverrideNoChildren<LoadingStatusProps>({ className: 'text-sm opacity-80' }, propsLoading)}>
        {labels.admin.accountLoading}
      </LoadingStatus>
    )
  const { account, passkeys, sessions } = detail
  const disabled = account.status === 'disabled'

  /**
   * Run a change after asking, warning first when it signs the admin out; then read the account again, or, when the
   * change ended the admin's own session, the session, which signs the page out.
   *
   * @param question - What is asked.
   * @param signsOut - Whether the change ends the admin's own session.
   * @param change - The change; it resolves to the words that confirm it.
   */
  const ask = (question: Parameters<typeof confirm>[0], signsOut: boolean, change: () => Promise<string>) =>
    void confirm(
      signsOut
        ? {
            ...question,
            description: (
              <>
                {question.description} {labels.admin.ownAccount}
              </>
            ),
          }
        : question,
    ).then((confirmed) =>
      confirmed
        ? run(async () => {
            const done = await change()
            if (signsOut) await passkeySessionStore(client).refresh()
            else {
              const reread = await client.admin.accountGet({ address })
              setDetail(reread)
              onChanged?.(reread.account)
            }
            return done
          })
        : undefined,
    )

  return (
    <Fieldset.Root {...widgetOverrideNoChildren<Fieldset.Root.Props>({ className: 'items-start', disabled: pending }, propsFieldset)}>
      <Fieldset.Legend {...widgetOverrideNoChildren<Fieldset.Legend.Props>({}, propsLegend)}>
        {account.displayName ?? account.address}
      </Fieldset.Legend>
      <p {...widgetOverrideNoChildren<ComponentProps<'p'>>({ className: 'm-0 text-sm opacity-80' }, propsSummary)}>
        {labels.admin.account({ ...account, createdAt: new Date(account.createdAt), sessions: sessions.length })}
      </p>
      <ul
        {...widgetOverrideNoChildren<ComponentProps<'ul'>>(
          { 'aria-label': labels.admin.accountPasskeys(account.address), className: 'm-0 grid list-none gap-4 p-0' },
          propsList,
        )}
      >
        {passkeys.map((passkey) => (
          <li
            key={passkey.id}
            // the passkey, then its action on a row of its own
            {...widgetOverrideNoChildren<ComponentProps<'li'>>({ className: 'grid justify-items-start gap-2' }, propsPasskey)}
          >
            <span>
              {passkey.label} <span className='text-sm opacity-80'>({passkey.authenticatorName})</span>
            </span>
            <Button
              data-variant='danger'
              aria-label={labels.admin.removePasskey(passkey.label)}
              onClick={() =>
                ask(
                  {
                    title: labels.admin.removePasskeyTitle(passkey.label),
                    description: labels.admin.removePasskeyDescription,
                    confirmLabel: labels.admin.remove,
                    confirmVariant: 'danger',
                  },
                  // the sessions a passkey opened end with it
                  passkey.id === session.passkey.id,
                  async () => {
                    await client.admin.passkeyRemove({ id: passkey.id })
                    return labels.admin.passkeyRemoved(passkey.label)
                  },
                )
              }
              {...widgetOverrideNoChildren<Button.Props>({}, propsRemovePasskey)}
            >
              {labels.admin.remove}
            </Button>
          </li>
        ))}
      </ul>
      <div {...widgetOverrideNoChildren<ComponentProps<'div'>>({ className: 'flex flex-wrap gap-2' }, propsActions)}>
        <Button
          onClick={() =>
            ask(
              disabled
                ? { title: labels.admin.enableTitle(account.address), confirmLabel: labels.admin.enable }
                : {
                    title: labels.admin.disableTitle(account.address),
                    description: labels.admin.disableDescription,
                    confirmLabel: labels.admin.disable,
                  },
              own && !disabled,
              async () => {
                await client.admin.accountUpdate({ address, status: disabled ? 'active' : 'disabled' })
                return disabled ? labels.admin.accountEnabled(account.address) : labels.admin.accountDisabled(account.address)
              },
            )
          }
          {...widgetOverrideNoChildren<Button.Props>({}, propsDisable)}
        >
          {disabled ? labels.admin.enable : labels.admin.disable}
        </Button>
        <Button
          data-variant='danger'
          disabled={sessions.length === 0}
          onClick={() =>
            ask(
              {
                title: labels.admin.endSessionsTitle(account.address),
                confirmLabel: labels.admin.endSessions,
                confirmVariant: 'danger',
              },
              own,
              async () => {
                await client.admin.sessionsEnd({ address })
                return labels.admin.sessionsEnded(account.address)
              },
            )
          }
          {...widgetOverrideNoChildren<Button.Props>({}, propsEndSessions)}
        >
          {labels.admin.endSessions}
        </Button>
        <Button
          data-variant='danger'
          onClick={() =>
            void confirm({
              title: labels.admin.deleteTitle(account.address),
              description: own ? (
                <>
                  {labels.admin.deleteDescription} {labels.admin.ownAccount}
                </>
              ) : (
                labels.admin.deleteDescription
              ),
              confirmLabel: labels.admin.delete,
              confirmVariant: 'danger',
            }).then((confirmed) =>
              confirmed
                ? run(async () => {
                    await client.admin.accountDelete({ address })
                    onChanged?.(null)
                    if (own) await passkeySessionStore(client).refresh()
                    return labels.admin.accountDeleted(account.address)
                  })
                : undefined,
            )
          }
          {...widgetOverrideNoChildren<Button.Props>({}, propsDelete)}
        >
          {labels.admin.delete}
        </Button>
        <Button
          onClick={() =>
            void run(async () => {
              setDetail(await client.admin.accountGet({ address }))
              return labels.admin.accountRefreshed(account.address)
            })
          }
          {...widgetOverrideNoChildren<Button.Props>({}, propsRefresh)}
        >
          {labels.admin.refresh}
        </Button>
      </div>
      <PasskeyAlert error={error} />
    </Fieldset.Root>
  )
}

/**
 * The app's accounts, a page at a time, and the one chosen to manage.
 *
 * @param props - Accounts props.
 * @param props.overrides - Props for the layout, the fieldset and legend, the empty note, the list, each account's
 *   row, the button that loads more, and the overrides of the account detail it opens.
 */
function Accounts({ overrides = {} }: { overrides?: PasskeyAdminAccountsOverrides }) {
  const { propsLayout, propsFieldset, propsLegend, propsEmpty, propsList, propsRow, propsMore, propsAccount = {} } = overrides
  const { client, labels } = useAdmin()
  const [accounts, setAccounts] = useState<PasskeyAccount[]>([])
  const [next, setNext] = useState<string | undefined>()
  const [selected, setSelected] = useState<string | null>(null)
  const { pending, error, run } = useAdminAction()

  useEffect(() => {
    let active = true
    client.admin
      .accountsList({ limit: 20 })
      .then((page) => {
        if (!active) return
        setAccounts(page.accounts)
        setNext(page.next)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [client])

  const more = () =>
    run(async () => {
      const page = await client.admin.accountsList({ limit: 20, after: next })
      setAccounts((list) => [...list, ...page.accounts])
      setNext(page.next)
      return labels.admin.moreLoaded(page.accounts.length)
    })

  const changed = (account: PasskeyAccount | null) => {
    if (account) setAccounts((list) => list.map((item) => (item.address === account.address ? account : item)))
    else {
      setAccounts((list) => list.filter((item) => item.address !== selected))
      setSelected(null)
    }
  }

  return (
    <div {...widgetOverrideNoChildren<ComponentProps<'div'>>({ className: 'grid gap-4' }, propsLayout)}>
      <Fieldset.Root {...widgetOverrideNoChildren<Fieldset.Root.Props>({ className: 'items-start', disabled: pending }, propsFieldset)}>
        <Fieldset.Legend {...widgetOverrideNoChildren<Fieldset.Legend.Props>({}, propsLegend)}>{labels.admin.accounts}</Fieldset.Legend>
        {accounts.length === 0 ? (
          <p {...widgetOverrideNoChildren<ComponentProps<'p'>>({ className: 'm-0 text-sm opacity-80' }, propsEmpty)}>{labels.admin.accountsEmpty}</p>
        ) : (
          <ul
            {...widgetOverrideNoChildren<ComponentProps<'ul'>>(
              { 'aria-label': labels.admin.accounts, className: 'm-0 grid list-none gap-1 self-stretch p-0' },
              propsList,
            )}
          >
            {accounts.map((account) => (
              <li key={account.address}>
                <Button
                  aria-pressed={selected === account.address}
                  onClick={() => setSelected(account.address)}
                  {...widgetOverrideNoChildren<Button.Props>({ className: 'grid w-full justify-items-start text-start' }, propsRow)}
                >
                  <span className='font-semibold'>{account.displayName ?? account.address}</span>
                  <span className='text-xs opacity-80'>
                    {account.address} · {labels.admin.accountStatus(account.status)}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
        {next && (
          <Button
            onClick={() => void more()}
            {...widgetOverrideNoChildren<Button.Props>({}, propsMore)}
          >
            {labels.admin.more}
          </Button>
        )}
        <PasskeyAlert error={error} />
      </Fieldset.Root>
      {selected && (
        <Account
          key={selected}
          address={selected}
          onChanged={changed}
          overrides={propsAccount.overrides}
        />
      )}
    </div>
  )
}

/**
 * The app's administration for a signed-in admin: its settings, access entries and accounts, whose passkeys and
 * sessions can be ended, and which can be disabled or deleted for good. An account the app's `admins` setting does not
 * cover sees why. Its parts, `Settings`, `Access`, `Accounts` and `Account`, can be placed apart inside `PasskeyAdmin.Root`.
 *
 * @param props - Admin props.
 */
function PasskeyAdminArea(props: PasskeyAdminProps) {
  return (
    <Root {...props}>
      <Settings />
      <Access />
      <Accounts />
    </Root>
  )
}

/**
 * A choice of the admin forms, sent with the form under its `name`: bui's select, its options labelled.
 *
 * @param props - Select props. `name`: The form field it fills. `initialValue`: The choice made until the admin picks
 * another.
 */
function AdminSelect<T extends string>({
  name,
  label,
  options,
  initialValue,
}: Pick<SelectWidgetRootProps<T>, 'name' | 'initialValue'> & {
  /** Accessible name of its trigger. */
  label: NonNullable<ComponentProps<typeof Select.Trigger>['aria-label']>
  /** The choices, each a value with its label. */
  options: readonly CtrlSelectOptionItem<T>[]
}) {
  return (
    <SelectWidget.Root
      name={name}
      items={options}
      initialValue={initialValue}
    >
      <Select.Trigger aria-label={label}>
        <Select.Value />
        <Select.Icon>▾</Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                >
                  <Select.ItemIndicator>✓</Select.ItemIndicator>
                  <Select.ItemText>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </SelectWidget.Root>
  )
}

export const PasskeyAdmin = Object.assign(PasskeyAdminArea, { Root, Settings, Access, Accounts, Account })

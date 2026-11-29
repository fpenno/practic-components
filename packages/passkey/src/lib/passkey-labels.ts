import type { PasskeyErrorCode } from '../protocol/actions'

/** A passkey as the labels word it. */
export type PasskeyLabelsNamed = { label: string; address: string }

/**
 * Every text the passkey components show, grouped by the component that shows it. The components show them in English,
 * from `passkeyLabelsEn`, unless their `labels` replace some; a complete object of this type words them all in another
 * language. Texts that include values are functions of them.
 */
export type PasskeyLabels = {
  create: {
    legend: string
    /** Title while sign-up is closed, when the form only adds passkeys to existing accounts. */
    legendClosed: string
    intro: string
    introClosed: string
    address: string
    addressHelp: string
    addressPlaceholder: string
    send: string
    codeSent: (sent: { address: string; length: number; expiresAt: Date }) => string
    displayName: string
    displayNameHelp: string
    label: string
    labelHelp: string
    confirm: string
    resend: string
    startOver: string
    signedUp: (passkey: PasskeyLabelsNamed) => string
    added: (passkey: PasskeyLabelsNamed) => string
    another: string
  }
  continue: {
    legend: string
    intro: (listed: number) => string
    passkeys: string
    details: (passkey: { displayName: string; address: string; authenticatorName: string; synced: boolean; lastUsedAt?: Date }) => string
    forget: string
    forgetLabel: (passkey: PasskeyLabelsNamed) => string
    pick: string
  }
  profile: {
    legend: string
    name: string
    nameHelp: (address: string) => string
    save: string
  }
  list: {
    legend: string
    passkeys: string
    passkey: (label: string) => string
    name: string
    details: (passkey: { authenticatorName: string; synced: boolean; createdAt: Date; current: boolean }) => string
    /** The accessible name of a passkey's name, which turns into a field when pressed. */
    rename: (label: string) => string
    /** Shown below the field while a name is edited. */
    editHint: string
    remove: string
    removeTitle: (label: string) => string
    removeDescription: string
  }
  signOut: {
    signOut: string
    everywhere: string
  }
  admin: {
    label: string
    /** Shown while the admin area reads the session and the settings. */
    loading: string
    /** Shown while one account's detail is read. */
    accountLoading: string
    settings: string
    signup: string
    signupOpen: string
    signupInvited: string
    signupClosed: string
    admins: string
    adminsHelp: string
    lifetimeHours: string
    idleHours: string
    saveSettings: string
    access: string
    accessEntries: string
    accessEmpty: string
    accessRule: (rule: 'allowed' | 'denied') => string
    pattern: string
    patternHelp: string
    rule: string
    add: string
    removeEntry: (pattern: string) => string
    accounts: string
    accountsEmpty: string
    accountStatus: (status: 'active' | 'disabled') => string
    account: (account: {
      address: string
      status: 'active' | 'disabled'
      createdAt: Date
      createdVia: 'signup' | 'invited'
      sessions: number
    }) => string
    accountPasskeys: (address: string) => string
    removePasskey: (label: string) => string
    removePasskeyTitle: (label: string) => string
    removePasskeyDescription: string
    enable: string
    enableTitle: (address: string) => string
    disable: string
    disableTitle: (address: string) => string
    disableDescription: string
    endSessions: string
    endSessionsTitle: (address: string) => string
    delete: string
    deleteTitle: (address: string) => string
    deleteDescription: string
    refresh: string
    more: string
    remove: string
    /** Added to the question before a change that signs the admin out, made to their own account. */
    ownAccount: string
    /** What each toast's close button shows. */
    dismiss: string
    /** The toasts that confirm each change. */
    settingsSaved: string
    entrySet: (entry: { pattern: string; rule: 'allowed' | 'denied' }) => string
    entryRemoved: (pattern: string) => string
    passkeyRemoved: (label: string) => string
    accountEnabled: (address: string) => string
    accountDisabled: (address: string) => string
    sessionsEnded: (address: string) => string
    accountDeleted: (address: string) => string
    accountRefreshed: (address: string) => string
    moreLoaded: (count: number) => string
  }
  /** Why a request failed: the server's refusals by code, and the browser's own errors. */
  errors: Record<Exclude<PasskeyErrorCode, 'rate-limited'>, string> & {
    'rate-limited': (retryAfter: number | undefined) => string
    /** The user cancelled the device's prompt, or it timed out. */
    cancelled: string
    /** The device already holds a passkey for the account. */
    exists: string
    /** The page is not served over HTTPS or on localhost. */
    insecure: string
    /** Anything else. */
    failed: string
  }
}

/**
 * The texts a component's `labels` may replace: any of the groups named, each with any of its texts, while the rest stay
 * in English.
 */
export type PasskeyLabelsInput<Group extends keyof PasskeyLabels = keyof PasskeyLabels> = { [Key in Group]?: Partial<PasskeyLabels[Key]> }

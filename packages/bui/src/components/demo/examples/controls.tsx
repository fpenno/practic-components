import { Persist, type PersistKeys, type PersistValue } from '@/components/persist'
import { downloadJson, jsonIsObject, type ValidationResult } from '@/lib/files'
import { ButtonCopy } from '@/widgets/controls/button-copy'
import { ButtonIcon } from '@/widgets/controls/button-icon'
import { ButtonDownload } from '@/widgets/controls/button-download'
import { JsonFileActions } from '@/widgets/controls/json-file-actions'
import { LoadingStatus } from '@/widgets/controls/loading'
import { SuggestInput } from '@/widgets/controls/suggest-input'
import { CtrlSelectValue } from '@/widgets/controls/select-value'
import { useState } from 'react'

type Profile = { name: string }

const initialProfile: Profile = { name: 'Ada' }

/**
 * Accepts files holding an object with a string `name`.
 *
 * @param value - Parsed JSON from the chosen file.
 */
const validateProfile = (value: PersistValue): ValidationResult<Profile> =>
  jsonIsObject(value) && typeof value.name === 'string'
    ? { ok: true, value: { name: value.name } }
    : { ok: false, error: 'Expected { "name": "…" }.' }

/**
 * Shows copying and downloading text, and saving and loading a validated JSON file.
 *
 * @param props - Optional persistence keys for the loaded profile; without `data-attr` it stays local.
 */
export function FileControlsExample(props: PersistKeys) {
  return (
    <Persist.Root
      {...props}
      initialValue={initialProfile}
    >
      {({ value, setValue }) => (
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          <p style={{ margin: 0 }}>Profile: {value.name}</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <ButtonCopy
              text={JSON.stringify(value)}
              labels={{ idle: 'Copy', copied: 'Copied', failed: 'Copy failed' }}
            />
            <ButtonDownload
              fileName='profile.txt'
              text={value.name}
            >
              Download name
            </ButtonDownload>
          </div>
          <JsonFileActions
            labels={{ download: 'Download', load: 'Load file', invalidJson: 'The file is not valid JSON.' }}
            onDownload={() => downloadJson('profile.json', value)}
            validate={validateProfile}
            onLoad={setValue}
          />
        </div>
      )}
    </Persist.Root>
  )
}

const fruits = ['Apple', 'Banana', 'Cherry']
const vegetables = ['Carrot', 'Leek', 'Pea']

type ChoiceState = { produce: string | null; colour: string }

const initialChoices: ChoiceState = { produce: null, colour: '' }

/**
 * Shows choosing a string from grouped values, and typing free text with suggestions.
 *
 * @param props - Optional persistence keys; without `data-attr` the choices stay local.
 */
export function ChoiceControlsExample(props: PersistKeys) {
  return (
    <Persist.Root
      {...props}
      initialValue={initialChoices}
    >
      {({ value, setValue }) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <CtrlSelectValue
            aria-label='Produce'
            value={value.produce}
            groups={[
              { label: 'Fruits', values: fruits },
              { label: 'Vegetables', values: vegetables },
            ]}
            placeholder='Choose produce…'
            onValueChange={(produce) => setValue((current) => ({ ...current, produce }))}
          />
          <SuggestInput
            aria-label='Colour'
            value={value.colour}
            suggestions={['Crimson', 'Indigo', 'Olive', 'Teal']}
            placeholder='Any colour'
            onValueChange={(colour) => setValue((current) => ({ ...current, colour }))}
          />
        </div>
      )}
    </Persist.Root>
  )
}

/**
 * Shows a button with an icon whose action takes a moment: pressed, it turns busy until the action ends, so it cannot be
 * pressed twice and shows it is working.
 */
export function ButtonIconExample() {
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(0)

  const save = () => {
    setPending(true)
    // stands in for a request
    setTimeout(() => {
      setPending(false)
      setSaved((count) => count + 1)
    }, 1500)
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <ButtonIcon
        pending={pending}
        onClick={save}
        icon={
          <svg
            width='1em'
            height='1em'
            viewBox='0 0 24 24'
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            aria-hidden
          >
            <path d='M20 6 9 17l-5-5' />
          </svg>
        }
      >
        Save
      </ButtonIcon>
      <span role='status'>{saved === 0 ? 'Not saved yet' : `Saved ${saved}×`}</span>
    </div>
  )
}

/** Shows the status that stands in for content on its way, as a `Suspense` fallback would, until the content arrives. */
export function LoadingStatusExample() {
  const [loaded, setLoaded] = useState(false)

  return (
    <div style={{ display: 'grid', gap: '0.5rem', justifyItems: 'start' }}>
      {loaded ? <p style={{ margin: 0 }}>Three accounts loaded.</p> : <LoadingStatus>Loading accounts…</LoadingStatus>}
      <ButtonIcon onClick={() => setLoaded((value) => !value)}>{loaded ? 'Load again' : 'Finish loading'}</ButtonIcon>
    </div>
  )
}

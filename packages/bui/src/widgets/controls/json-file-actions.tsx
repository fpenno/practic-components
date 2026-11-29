import { Button } from '@/components/base-ui/styled'
import type { PersistValue } from '@/components/persist'
import { readJsonFile, type ValidationResult } from '@/lib/files'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import { useRef, useState, type ChangeEvent, type ComponentProps } from 'react'

/** Texts of {@link JsonFileActions}. */
export type JsonFileActionsLabels = {
  download: string
  load: string
  /** Why a file that is not JSON was refused. */
  invalidJson: string
}

/** Props for the elements {@link JsonFileActions} draws, applied after its own (bui's `WidgetOverrides`). */
export type JsonFileActionsOverrides = WidgetOverrides<{
  Actions: ComponentProps<'div'>
  Download: Button.Props
  Load: Button.Props
  Error: ComponentProps<'p'>
}>

/**
 * Offer download and validated upload of JSON content, showing why a rejected file could not be loaded.
 *
 * @param props - File action properties.
 * @param props.onDownload - Saves the current content; omitted while there is nothing to save.
 * @param props.validate - Turns parsed JSON into typed content, or explains why it is invalid.
 * @param props.onLoad - Receives content that passed validation.
 * @param props.labels - Texts of the buttons, and why a file that is not JSON was refused.
 * @param props.overrides - Props for the row of buttons, each button and the error.
 */
export function JsonFileActions<T>({
  onDownload,
  validate,
  onLoad,
  labels,
  overrides = {},
}: {
  onDownload?: () => void
  validate: (value: PersistValue) => ValidationResult<T>
  onLoad: (value: T) => void
  labels: JsonFileActionsLabels
  overrides?: JsonFileActionsOverrides
}) {
  const { propsActions, propsDownload, propsLoad, propsError } = overrides
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  /**
   * Parse and validate the chosen file, loading it only when it is valid.
   *
   * @param event - Change event of the hidden file input.
   */
  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    // Clear the selection so choosing the same file again still triggers a change
    input.value = ''
    if (!file) return

    const parsed = await readJsonFile(file)
    const result: ValidationResult<T> = parsed.ok ? validate(parsed.value) : { ok: false, error: labels.invalidJson }
    if (!result.ok) return setError(result.error)

    setError(null)
    onLoad(result.value)
  }

  /** Opens the file picker of the hidden input. */
  const chooseFile = () => inputRef.current?.click()

  return (
    <>
      <div
        {...widgetOverrideNoChildren<ComponentProps<'div'>>(
          { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' } },
          propsActions,
        )}
      >
        <Button {...widgetOverrideNoChildren<Button.Props>({ disabled: !onDownload, onClick: onDownload }, propsDownload)}>{labels.download}</Button>
        {/* the handler precedes the override, whose props win; set beside it, it reads the ref only on a press */}
        <Button
          onClick={chooseFile}
          {...widgetOverrideNoChildren<Button.Props>({}, propsLoad)}
        >
          {labels.load}
        </Button>
      </div>
      <input
        ref={inputRef}
        type='file'
        accept='application/json,.json'
        hidden
        onChange={(event) => void handleFileChange(event)}
      />
      {error && (
        <p
          {...widgetOverrideNoChildren<ComponentProps<'p'>>(
            { role: 'alert', style: { margin: 0, fontSize: '0.75rem', color: 'light-dark(#dc2626, #f87171)' } },
            propsError,
          )}
        >
          {error}
        </p>
      )}
    </>
  )
}

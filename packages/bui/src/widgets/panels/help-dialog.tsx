import { appChromeIconStyle } from '@/components/app/app-chrome'
import { Dialog } from '@/components/base-ui/styled'
import { widgetOverride, widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { ComponentProps, ReactNode } from 'react'

/**
 * The "?" button floating over content, beside a settings cog, in the app chrome. Named by its `aria-label`, which
 * is required since it shows only a glyph; its children replace the "?".
 *
 * @param props - The trigger's props, Base UI's own. `style`: Added to the chrome's look. `children`: What it shows;
 * "?" unless given.
 */
function TriggerChrome({ style, children = '?', ...props }: Dialog.Trigger.Props & Required<Pick<Dialog.Trigger.Props, 'aria-label'>>) {
  return (
    <Dialog.Trigger
      {...props}
      style={{ ...appChromeIconStyle, fontWeight: 600, ...style }}
    >
      {children}
    </Dialog.Trigger>
  )
}

/** Props for the elements `HelpDialog.Popup` renders, applied after its own (bui's `WidgetOverrides`). */
export type HelpDialogPopupOverrides = WidgetOverrides<{
  Backdrop: Dialog.Backdrop.Props
  Popup: Dialog.Popup.Props
  Header: ComponentProps<'div'>
  Title: Dialog.Title.Props
  Close: Dialog.Close.Props
  Body: ComponentProps<'div'>
}>

export type HelpDialogPopupProps = {
  /** The dialog's title, and its accessible name. */
  title: Dialog.Title.Props['children']
  /** Accessible name of the close button, which shows "×", such as `Close Layout help`. */
  closeLabel: NonNullable<Dialog.Close.Props['aria-label']>
  /** Props for the elements it renders, applied after its own; a `className` or `style` adds to its own. */
  overrides?: HelpDialogPopupOverrides
  /** The help, which scrolls below the title: `MarkdownContent`, or any content. */
  children: ReactNode
}

/**
 * The help itself: a backdrop, and a popup whose title and close button stay at the top while the help below them
 * scrolls, in one column that never wraps (themes let dialog content wrap, which put long help beside the title).
 *
 * @param props - Popup props.
 */
function Popup({ title, closeLabel, overrides = {}, children }: HelpDialogPopupProps) {
  const { propsBackdrop, propsPopup, propsHeader, propsTitle, propsClose, propsBody } = overrides
  return (
    <Dialog.Portal>
      <Dialog.Backdrop {...widgetOverride<Dialog.Backdrop.Props>({}, propsBackdrop)} />
      <Dialog.Popup
        {...widgetOverrideNoChildren<Dialog.Popup.Props>(
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              flexWrap: 'nowrap',
              width: 'min(36rem, calc(100vw - 2rem))',
              maxHeight: 'min(80vh, 48rem)',
            },
          },
          propsPopup,
        )}
      >
        <div {...widgetOverride<ComponentProps<'div'>>({ style: { display: 'flex', alignItems: 'center', gap: '0.5rem' } }, propsHeader)}>
          <Dialog.Title {...widgetOverrideNoChildren<Dialog.Title.Props>({ style: { flex: 1 } }, propsTitle)}>{title}</Dialog.Title>
          <Dialog.Close {...widgetOverrideNoChildren<Dialog.Close.Props>({ 'aria-label': closeLabel }, propsClose)}>×</Dialog.Close>
        </div>
        {/* only the help scrolls, so the title and close button stay in view */}
        <div
          {...widgetOverride<ComponentProps<'div'>>(
            { style: { flex: '1 1 auto', overflowY: 'auto', minHeight: 0, paddingRight: '0.25rem' } },
            propsBody,
          )}
        >
          {children}
        </div>
      </Dialog.Popup>
    </Dialog.Portal>
  )
}

/**
 * The parts a dialog of instructions adds to Base UI's: `TriggerChrome`, the "?" floating beside a settings cog, and
 * `Popup`, the title and close button fixed above the scrolling help. The rest are the styled parts: `Dialog.Root`,
 * `Dialog.Trigger` for a trigger with a text of the caller's, and `MarkdownContent` for help kept in a Markdown file,
 * its `values` filled into its placeholders.
 *
 * @example
 * <Dialog.Root>
 *   <HelpDialog.TriggerChrome aria-label='Layout help' />
 *   <HelpDialog.Popup title='Layout help' closeLabel='Close Layout help'>
 *     <MarkdownContent>{layoutHelp}</MarkdownContent>
 *   </HelpDialog.Popup>
 * </Dialog.Root>
 */
export const HelpDialog = { TriggerChrome, Popup }

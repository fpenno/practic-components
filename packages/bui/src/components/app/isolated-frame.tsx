import { PortalContainerProvider } from '@/components/base-ui/portal-container'
import { useLayoutEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { appChromeVariables } from './app-chrome'
import { SafeAreaContext } from './safe-area-context'
import { themeApplyColorMode, useTheme } from './use-theme'

export type IsolatedFrameProps = Omit<ComponentProps<'iframe'>, 'children' | 'srcDoc' | 'ref'> & {
  /** Names the frame for assistive technology. */
  title: string
  /** The only CSS inside the frame: none of the page's stylesheets reach it. */
  css?: string
  /** Content rendered inside the frame, still part of the page's React tree (context, state, and events). */
  children: ReactNode
}

const blankDocument = '<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>'

/**
 * Replays the frame's load when its document had loaded before React hydrated the iframe, as on a server-rendered page:
 * React listens for `load` only from hydration on, so it never heard it, and the frame stayed empty. Defined once, so
 * React calls it only when the iframe is attached, never again on each render.
 *
 * @param iframe - The frame, once attached.
 */
const isolatedFrameReplayLoad = (iframe: HTMLIFrameElement | null) => {
  const frameDocument = iframe?.contentDocument
  if (frameDocument?.URL === 'about:srcdoc' && frameDocument.readyState === 'complete') iframe?.dispatchEvent(new Event('load'))
}

/**
 * Renders its children inside a same-origin iframe, so they are styled only by `css` and whatever they render, never
 * by the page's stylesheets, and the reverse. The children stay in the page's React tree, so context, state, and
 * events work as anywhere else. Styled popups opened inside portal into the frame's body, and the frame follows the
 * page's colour mode and has the app chrome variables, so themes using `light-dark()`, `.dark` or the app chrome look
 * the same as on the page.
 *
 * It is how a theme is previewed while the page around it keeps its own theme, as `@practic/bui-theme-editor` does.
 *
 * @param props - Iframe props, spread onto the frame. `style`: Merged over the frame's own style.
 */
export function IsolatedFrame({ title, css, children, style, ...props }: IsolatedFrameProps) {
  const { theme } = useTheme()
  const [frameDocument, setFrameDocument] = useState<Document | null>(null)

  // before paint, so the frame never shows the other mode
  useLayoutEffect(() => {
    if (frameDocument) themeApplyColorMode(frameDocument.documentElement, theme)
  }, [frameDocument, theme])

  return (
    <>
      <iframe
        {...props}
        ref={isolatedFrameReplayLoad}
        title={title}
        srcDoc={blankDocument}
        // the frame stays transparent only while its colour scheme matches the page's
        style={{ border: 0, colorScheme: theme, ...style }}
        onLoad={(event) => {
          setFrameDocument(event.currentTarget.contentDocument)
          props.onLoad?.(event)
        }}
      />
      {frameDocument &&
        createPortal(
          <PortalContainerProvider value={frameDocument.body}>
            {/* the page's safe area lies in another document, so popups inside are bounded by the frame's viewport */}
            <SafeAreaContext value={{ boundary: null, portal: null }}>
              {/* `AppChromeVariables` hoists into the page's head, which the frame does not see */}
              <style>{appChromeVariables}</style>
              {css && <style>{css}</style>}
              {children}
            </SafeAreaContext>
          </PortalContainerProvider>,
          frameDocument.body,
        )}
    </>
  )
}

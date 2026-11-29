import { appChromeBorder, appChromeIconStyle } from '@/components/app/app-chrome'
import { widgetOverrideNoChildren, type WidgetOverrides } from '@/lib/overrides'
import type { ComponentProps, ReactNode } from 'react'
import { PanelFloating, type PanelFloatingProps } from './panel-floating'

export type PanelSettingsProps = Omit<PanelFloatingProps, 'title' | 'trigger'> & {
  /** Accessible name of the cog button and title of the panel. */
  label: string
}

/**
 * A {@link PanelFloating} of actions and configuration opened from a cog button that floats over content, wearing the
 * app chrome. Place it with a `SafeArea`, whose bounds the panel also stays within.
 *
 * @param props - Settings panel properties; everything but the label is passed to the floating panel.
 */
export function PanelSettings({ label, ...props }: PanelSettingsProps) {
  return (
    <PanelFloating
      {...props}
      title={label}
      trigger={{
        'aria-label': label,
        // floats over content like the header, holding only the centred icon
        style: appChromeIconStyle,
        children: (
          <svg
            aria-hidden
            viewBox='0 0 24 24'
            width='20'
            height='20'
            fill='none'
            stroke='currentColor'
            strokeWidth={2}
            strokeLinecap='round'
            strokeLinejoin='round'
          >
            <path d='M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' />
            <circle
              cx='12'
              cy='12'
              r='3'
            />
          </svg>
        ),
      }}
    />
  )
}

/** Props for the elements a `PanelSection` draws, applied after its own (bui's `WidgetOverrides`). */
export type PanelSectionOverrides = WidgetOverrides<{ Section: ComponentProps<'section'>; Heading: ComponentProps<'h3'> }>

/**
 * Group related content under a heading inside a {@link PanelFloating}, divided from what comes before it.
 *
 * @param props - Section properties.
 * @param props.title - Heading shown above the section.
 * @param props.children - Section content.
 * @param props.overrides - Props for the section and its heading.
 */
export function PanelSection({ title, children, overrides = {} }: { title: string; children: ReactNode; overrides?: PanelSectionOverrides }) {
  return (
    <section
      {...widgetOverrideNoChildren<ComponentProps<'section'>>(
        // divides like the header's edge
        { style: { display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingTop: '0.75rem', borderTop: appChromeBorder } },
        overrides.propsSection,
      )}
    >
      <h3
        {...widgetOverrideNoChildren<ComponentProps<'h3'>>(
          { style: { margin: 0, fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', opacity: 0.7 } },
          overrides.propsHeading,
        )}
      >
        {title}
      </h3>
      {children}
    </section>
  )
}

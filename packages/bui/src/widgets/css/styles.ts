import type { CSSProperties } from 'react'

// the CSS widgets lay themselves out with inline styles, leaving every look to the theme's part classes, so they work
// without Tailwind and inside frames that hold only a theme, such as the theme editor's preview

/** Children stacked with even spacing, shrinking with their container. */
export const styleStack: CSSProperties = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '0.5rem', minWidth: 0 }

/** Children in a line, centred vertically. */
export const styleRow: CSSProperties = { display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }

/** A short explanation beside a control. */
export const styleNote: CSSProperties = { margin: 0, fontSize: '0.75rem', opacity: 0.7 }

/** Code, such as a value or a property name. */
export const styleCode: CSSProperties = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.75rem' }

/** A control that takes the room left in its row. */
export const styleGrow: CSSProperties = { flex: 1, minWidth: 0 }

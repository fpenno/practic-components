import { persistCreateState, persistFormat } from '@practic/persist'

/** The view's zoom, as this release keeps it. */
export type Zoom = { level: number }

/** How the zoom is stored, reading the bare number earlier releases stored as version 0. */
// version 1 stores { level }; before it had a format, the zoom was stored as a bare number
export const zoomFormat = persistFormat<Zoom>({
  version: 1,
  read: (stored, version) => {
    if (version === 0) return typeof stored === 'number' ? { level: stored } : undefined
    if (typeof stored !== 'object' || stored === null || !('level' in stored)) return undefined
    return typeof stored.level === 'number' ? { level: stored.level } : undefined
  },
})

/** The zoom, stored with its format, so a release that changes its shape still reads what users have. */
export const zoom = persistCreateState<Zoom>({ key: 'practic_my-app_view', attr: 'zoom', initialValue: { level: 1 }, format: zoomFormat })

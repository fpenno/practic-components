import { createContext } from 'react'

export type SafeAreaElements = { boundary: HTMLElement | null; portal: HTMLElement | null }

// popups stay within `boundary` and pages' panels portal into `portal`; kept out of the public exports, so only the
// components framing a page (`SafeArea`, `AppHeader`, `IsolatedFrame`) set them
export const SafeAreaContext = createContext<SafeAreaElements>({ boundary: null, portal: null })

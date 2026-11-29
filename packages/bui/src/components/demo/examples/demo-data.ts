import { persistStorageKey } from '@/components/persist'

// keeps the demo's persisted widget state apart from other stores on the same origin
export const storeKey = persistStorageKey('bui', 'demo')

// the choice widgets' items; the shorter lists take the first three
export const fruits = ['Apple', 'Banana', 'Cherry', 'Grape', 'Orange']

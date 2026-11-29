// the contract lives in @practic/persist, whose `core` has no dependencies; this entry keeps every name it had here
export * from '@practic/persist/core'
export { usePersistedStateIn, type PersistState } from '@practic/persist'
export * from './persist-root'
export * from './persisted-state'

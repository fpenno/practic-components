// The module loaded under a query (`@/lib/copies?copy=first`), which gives a module instance of its own, as a second
// installed version or a second bundle would: `copies.test.ts` counts two such copies
declare module '@/lib/copies?copy=*' {
  export * from '@/lib/copies'
}

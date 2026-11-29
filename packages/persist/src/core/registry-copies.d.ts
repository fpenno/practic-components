// The registry loaded under a query (`@/core/registry?copy=first`), which gives a module instance of its own, as a
// second installed version or a second bundle would: `registry.test.ts` shares one layer between two such copies
declare module '@/core/registry?copy=*' {
  export * from '@/core/registry'
}

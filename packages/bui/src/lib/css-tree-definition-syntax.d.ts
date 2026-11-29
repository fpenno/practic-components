// `@types/css-tree` types the value definition syntax parser only on the package root, which also bundles css-tree's
// property data; this subpath exposes the same parser alone, so its declarations reuse those types
declare module 'css-tree/definition-syntax' {
  import type { DefinitionSyntax } from 'css-tree'

  export const parse: DefinitionSyntax['parse']
  export const generate: DefinitionSyntax['generate']
  export const walk: DefinitionSyntax['walk']
}

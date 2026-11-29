// The packages' entries in the workspace registry (`workspace-registry.ts`, which re-exports them), apart from the apps'
// so a copy of the packages alone can leave the apps out; the package generator adds each new package here.

import type { PackageInfo } from './workspace-registry.ts'

// keyed by npm name; written as literals, not `${npmOrganisation}/…`, so the names stay a checked union rather than `string`
export const packagesInfo = {
  '@practic/template': { path: '_template', port: 3099, title: 'Practic [[template]]', shortTitle: '[[template]]' },
  '@practic/bui': {
    path: 'bui',
    port: 3005,
    title: 'Practic BUI (Base UI)',
    shortTitle: 'Base-UI Practic',
    // its host comparison alone takes about four of its six minutes
    checkShards: 2,
    sections: [
      { id: '', title: 'Widgets' },
      { id: 'persist', title: 'Persist', docs: '@practic/persist' },
    ],
  },
  '@practic/bui-theme-editor': { path: 'bui-theme-editor', port: 3025, title: 'Practic Base UI Theme Editor', shortTitle: 'Theme Editor' },
  '@practic/force-directed': {
    path: 'force-directed',
    port: 3015,
    title: 'Practic Force Directed',
    shortTitle: 'Force Directed',
    // twelve check scripts, about 19 minutes in one job; graphs.ts alone takes about 8
    checkShards: 3,
    fill: 'viewport',
    sections: [
      { id: 'force-graph', title: 'Force Graph' },
      { id: 'nodes-graph', title: 'Nodes Graph' },
      { id: 'layout', title: 'Layout' },
    ],
  },
  '@practic/passkey': { path: 'passkey', port: 3030, title: 'Practic Passkey', shortTitle: 'Passkey' },
  '@practic/persist': { path: 'persist', port: 3010, title: 'Practic Persist', shortTitle: 'Persist' },
  '@practic/tsconfig-builder': { path: 'tsconfig-builder', port: 3020, title: 'Practic TsConfig Builder', shortTitle: 'TsConfig Builder' },
} as const satisfies Record<string, PackageInfo>

// The apps registry with no apps, for a copy of the packages alone: `script-sync-repo-pkgs.ts` copies it there as
// `workspace-registry-apps.ts`, in place of this repository's own, so the copy builds and runs every package without
// naming the apps kept here. The registry loads with no apps because it looks up the app playing a role only when asked
// (`workspaceDemosApp()`). Type-checked with the rest of `shared`, so it keeps the shape `workspace-registry.ts` expects.

import type { WorkspaceInfo } from './workspace-registry.ts'

export const appsInfo = {} as const satisfies Record<string, WorkspaceInfo>

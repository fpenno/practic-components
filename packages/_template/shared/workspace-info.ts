import path from 'node:path'

import { appsInfo, isWorkspaceName, packagesInfo, type WorkspaceInfo, type WorkspaceName } from './workspace-registry.ts'

// the registry itself, which browser code imports directly; this module adds what needs Node's `path`
export * from './workspace-registry.ts'

/**
 * The workspace a file belongs to, from any folder inside it, such as a check script's `import.meta.dirname`: scripts
 * that act on their own package or app ask this instead of writing its name.
 *
 * @param folder - Absolute folder inside the package or app.
 */
export function workspaceOf(folder: string): WorkspaceName {
  for (let current = folder; path.dirname(current) !== current; current = path.dirname(current)) {
    const group = path.basename(path.dirname(current))
    if (group !== 'packages' && group !== 'apps') continue
    const groupInfo: Record<string, WorkspaceInfo> = group === 'apps' ? appsInfo : packagesInfo
    const name = Object.keys(groupInfo).find((key) => groupInfo[key]?.path === path.basename(current))
    if (name && isWorkspaceName(name)) return name
  }
  throw new Error(
    `${folder} is inside no package or app listed in packages/_template/shared/workspace-registry-packages.ts or workspace-registry-apps.ts`,
  )
}

/**
 * A package's or app's entry, found from its folder (`packages/<path>` or `apps/<path>`), so shared configs and
 * scripts called with `import.meta.dirname` or the working directory need no name.
 *
 * @param workspaceRoot - Absolute folder of the package or app.
 * @returns The workspace's name with its entry.
 */
export function workspaceInfoFromRoot(workspaceRoot: string) {
  const folder = path.basename(workspaceRoot)
  const group = path.basename(path.dirname(workspaceRoot))
  const groupInfo: Record<string, WorkspaceInfo> = group === 'apps' ? appsInfo : packagesInfo
  const entry = Object.entries(groupInfo).find(([, info]) => info.path === folder)
  if (!entry) throw new Error(`${group}/${folder} is not listed in packages/_template/shared/workspace-registry-${group}.ts`)
  const [name, info] = entry
  return { name, ...info }
}

// The registry of every package and app, importing only its entries (`workspace-registry-packages.ts` and
// `workspace-registry-apps.ts`), so browser code (the demos app's cards) reads the same entries as the scripts and
// configs. `workspace-info.ts` re-exports it beside the helpers that need Node's `path`.

import { appsInfo } from './workspace-registry-apps.ts'
import { packagesInfo } from './workspace-registry-packages.ts'

export { appsInfo, packagesInfo }

/**
 * What the workspace's configs need to know about a package or app, kept here once instead of in each script that
 * uses it: the dev server, the site and docs previews, the browser checks, and the package generator.
 */
export type WorkspaceInfo = {
  /** Folder of the package under `packages/`, or of the app under `apps/`. */
  path: string
  /** Port of its dev server, and of its site and docs previews. */
  port: number
  /**
   * What the repository relies on it for, so checks, the generator and the drift check name the role, never the
   * workspace: renaming or replacing it then changes this file alone.
   */
  role?: WorkspaceRole
  /** Where a deployed app serves its pages, for apps whose links, metadata and sitemap name their public address. */
  site?: WorkspaceSite
  /**
   * How many parts share its browser checks, for a workspace whose checks take too long for one: each part runs every
   * n-th check run (`SHARD=i/n` in `checks-run.ts`), as a task of its own on Vercel CI (`check:browser:<i>`, whose
   * scripts `bun run gen:sync` writes), so the slowest part sets the wait and a failing part reruns alone. 1 unless
   * given.
   */
  checkShards?: number
}

/**
 * Where an app is published, in three parts, so no route or address is written anywhere else: links, metadata, the
 * sitemap and the checks build every path and address from them.
 */
export type WorkspaceSite = {
  /** The address the app is published at, with no trailing slash, such as `https://example.com`. */
  origin: string
  /** The path the whole app is served under (Next's `basePath`), empty when it owns the origin, else such as `/apps`. */
  basePath: string
  /** The one path segment its pages live under, inside the app, such as `components`. */
  route: string
}

/** The roles a workspace plays for the rest of the repository; each is played by exactly one. */
export type WorkspaceRole =
  /** Shows every package's demo: the package generator adds each new one, and checks use it as a second host. */
  'demos'

export const npmOrganisation = '@practic'

/** A page of a package's demo, under a hash route of its own; the demos app shows each as a demo. */
export type WorkspaceDemoSection = {
  /** The page's route in the package's demo (`#/<id>`), empty for the page shown at its root. */
  id: string
  /** The page's name in the demo's navigation, and the suffix of its demo's title in the demos app. */
  title: string
  /** The package documenting the page where it is not the package showing it, as bui's demo shows persist's examples. */
  docs?: `${typeof npmOrganisation}/${string}`
}

/**
 * How a package's demo fills its card once opened in the demos app: `'viewport'` for a demo that fills the window it
 * is given, such as a canvas, which gets a card as tall as the screen; `'content'` for a page that grows with what it
 * shows, whose card grows with it so the app's page is the only thing that scrolls.
 */
export type WorkspaceDemoFill = 'viewport' | 'content'

/** A package's entry: where it lives, and the names its demo, docs and the demos app show. */
export type PackageInfo = WorkspaceInfo & {
  /**
   * The package's full name: its demo's header, its docs' name (`typedoc.json`) and its page's `<title>`, which the
   * drift check holds to this.
   */
  title: string
  /** The package's name on the demos app's cards and in its header's menu. */
  shortTitle: string
  /** The pages of its demo, in their navigation's order; none when the demo is one page. */
  sections?: readonly WorkspaceDemoSection[]
  /** How every page of its demo fills its card in the demos app; `'content'` unless given. */
  fill?: WorkspaceDemoFill
}

export const workspaceInfo = { ...packagesInfo, ...appsInfo }

export type WorkspaceName = keyof typeof workspaceInfo

/** A package's npm name, as the registry lists it. */
export type PackageName = keyof typeof packagesInfo

/** Every page id any package's demo has, so a misspelt one fails the type check. */
export type WorkspaceDemoSectionId = {
  [Name in PackageName]: (typeof packagesInfo)[Name] extends { sections: readonly { id: infer Id }[] } ? Id : never
}[PackageName]

/**
 * Narrows a name to one the registry lists.
 *
 * @param name - Name to check.
 */
export const isWorkspaceName = (name: string): name is WorkspaceName => Object.hasOwn(workspaceInfo, name)

/**
 * Narrows a name to a package the registry lists.
 *
 * @param name - Name to check.
 */
export const isPackageName = (name: string): name is PackageName => Object.hasOwn(packagesInfo, name)

/**
 * A package's name without its scope, such as `bui-theme-editor`: what its storage keys, docs path and demo ids are
 * named after.
 *
 * @param name - The package.
 */
export const workspaceBareName = (name: PackageName) => name.slice(name.indexOf('/') + 1)

/**
 * One demo of a package as the demos app shows it: its id, its names, the package showing it (`name`), its page's
 * route in that package's own demo (`section`, empty for the first page), its page's path under the demos app's route
 * (`path`, see `workspaceDemoPagePath`), the package documenting it (`docs`) and how it fills its open card (`fill`). A one-page demo is named after the package (`bui-theme-editor`, "Theme Editor"); each page
 * of a demo with sections is a demo of its own, suffixed with the page (`bui-persist`, "Base-UI Practic · Persist"),
 * except that the page at the demo's root keeps the package's id. `title` is that composed name, unique among the
 * demos for accessible names; `pageTitle` is the demo's own ("Persist"), shown beside its package's name.
 *
 * @param name - The package showing the demo.
 * @param section - The page of its demo, required when it has sections and refused when it has none.
 */
export function workspaceDemo(name: PackageName, section?: WorkspaceDemoSectionId) {
  const info: PackageInfo = packagesInfo[name]
  const id = workspaceBareName(name)
  if (section === undefined) {
    if (info.sections) throw new Error(`${name}'s demo has sections; name one of: ${info.sections.map((page) => `"${page.id}"`).join(', ')}`)
    return { id, name, section: '', path: id, title: info.shortTitle, pageTitle: info.shortTitle, docs: name, fill: workspaceDemoFill(info) }
  }
  const page = info.sections?.find((candidate) => candidate.id === section)
  if (!page) throw new Error(`${name}'s demo has no section "${section}"`)
  return workspaceDemoPage(name, info, page)
}

/**
 * One page of a package's demo with sections, as `workspaceDemo` shows it.
 *
 * @param name - The package showing the demo.
 * @param info - Its registry entry.
 * @param page - The page.
 */
function workspaceDemoPage(name: PackageName, info: PackageInfo, page: WorkspaceDemoSection) {
  const id = workspaceBareName(name)
  const docs = page.docs ?? name
  if (!isPackageName(docs)) throw new Error(`${name}'s section "${page.id}" is documented by ${docs}, which the registry does not list`)
  return {
    id: page.id ? `${id}-${page.id}` : id,
    name,
    section: page.id,
    path: workspaceDemoPagePath(name, info, page, docs),
    title: `${info.shortTitle} · ${page.title}`,
    pageTitle: page.title,
    docs,
    fill: workspaceDemoFill(info),
  }
}

/**
 * A demo page's path under the demos app's route, filed under the package it documents: that package's name for the
 * first page documenting it (`bui`, `persist` for bui's page showing persist's examples, `force-directed` for its
 * first graph), and the page's own route after it for the others (`force-directed/nodes-graph`).
 *
 * @param name - The package showing the page.
 * @param info - Its registry entry.
 * @param page - The page.
 * @param docs - The package documenting the page.
 */
function workspaceDemoPagePath(name: PackageName, info: PackageInfo, page: WorkspaceDemoSection, docs: PackageName) {
  const first = info.sections?.find((candidate) => (candidate.docs ?? name) === docs)
  return first === page ? workspaceBareName(docs) : `${workspaceBareName(docs)}/${page.id}`
}

/**
 * How a package's demo fills its card in the demos app, `'content'` unless its entry says otherwise.
 *
 * @param info - The package's registry entry.
 */
function workspaceDemoFill(info: PackageInfo): WorkspaceDemoFill {
  return info.fill ?? 'content'
}

/**
 * Every demo of a package, as `workspaceDemo` names each: one per page of its demo, in their navigation's order.
 *
 * @param name - The package showing the demos.
 */
export function workspaceDemos(name: PackageName) {
  const info: PackageInfo = packagesInfo[name]
  return info.sections ? info.sections.map((page) => workspaceDemoPage(name, info, page)) : [workspaceDemo(name)]
}

/**
 * The one workspace playing a role, such as the app showing every demo, so nothing else names it.
 *
 * @param role - The role.
 */
export function workspaceWithRole(role: WorkspaceRole): WorkspaceName {
  const entries: [string, WorkspaceInfo][] = Object.entries(workspaceInfo)
  const names = entries
    .filter(([, info]) => info.role === role)
    .map(([name]) => name)
    .filter(isWorkspaceName)
  const [name] = names
  if (names.length !== 1 || !name) throw new Error(`workspace-registry.ts must give the role "${role}" to exactly one workspace, not ${names.length}`)
  return name
}

/**
 * The app showing every package's demo, looked up when asked rather than when the registry loads, so a copy of the
 * packages alone, whose apps registry is blank (`workspace-registry-apps-blank.ts`), still loads it.
 */
export const workspaceDemosApp = () => workspaceWithRole('demos')

/**
 * Where an app is published, failing for an app the registry gives no `site`.
 *
 * @param app - The app.
 */
export function workspaceSite(app: WorkspaceName): WorkspaceSite {
  const info: WorkspaceInfo = workspaceInfo[app]
  if (!info.site) throw new Error(`${app} has no site in workspace-registry-apps.ts`)
  return info.site
}

/**
 * A path inside an app, under its pages' route, as its own routes and links name it (Next adds the `basePath` to
 * those), such as `/components` or `/components/bui`.
 *
 * @param app - The app.
 * @param path - The path under its route, with no leading slash; empty for the route itself.
 */
export function workspaceSitePath(app: WorkspaceName, path = '') {
  return `/${workspaceSite(app).route}${path ? `/${path}` : ''}`
}

/**
 * The same path as a browser requests it, with the app's `basePath`, for what Next does not prefix itself: plain
 * links to its static files, `fetch` and the web app manifest.
 *
 * @param app - The app.
 * @param path - The path under its route, with no leading slash; empty for the route itself.
 */
export function workspaceSiteHref(app: WorkspaceName, path = '') {
  return `${workspaceSite(app).basePath}${workspaceSitePath(app, path)}`
}

/**
 * The same path as a public address, for canonical links, the sitemap, structured data and links shared elsewhere.
 *
 * @param app - The app.
 * @param path - The path under its route, with no leading slash; empty for the route itself.
 */
export function workspaceSiteUrl(app: WorkspaceName, path = '') {
  return `${workspaceSite(app).origin}${workspaceSiteHref(app, path)}`
}

/**
 * The first demo a package documents, whose page in the demos app is the package's page, such as bui's Persist page
 * for `@practic/persist`.
 *
 * @param name - The documented package.
 */
export function workspaceDocumentedDemo(name: PackageName) {
  const demo = Object.keys(packagesInfo)
    .filter(isPackageName)
    .flatMap(workspaceDemos)
    .find((candidate) => candidate.docs === name)
  if (!demo) throw new Error(`No demo in the workspace registry is documented by ${name}`)
  return demo
}

/**
 * A package's page on the demos app's public site, which its npm `homepage` points to.
 *
 * @param name - The package.
 */
export function workspaceHomepage(name: PackageName) {
  return workspaceSiteUrl(workspaceDemosApp(), workspaceDocumentedDemo(name).path)
}

/**
 * A workspace's folder from the repository root, such as `packages/bui` or `apps/practic-demos`.
 *
 * @param name - The workspace.
 */
export function workspaceFolder(name: WorkspaceName) {
  return `${Object.hasOwn(appsInfo, name) ? 'apps' : 'packages'}/${workspaceInfo[name].path}`
}

// new packages take the first free port from here, in steps, as the existing ones do
const workspacePortFirst = 3005
const workspacePortStep = 5

/**
 * Whether a package or app already uses a port.
 *
 * @param port - Port to check.
 */
export function workspacePortTaken(port: number) {
  return Object.values(workspaceInfo).some((info) => info.port === port)
}

/**
 * The port a new package gets: the first free one in the sequence the packages share.
 */
export function workspacePortNext() {
  let port = workspacePortFirst
  while (workspacePortTaken(port)) port += workspacePortStep
  return port
}

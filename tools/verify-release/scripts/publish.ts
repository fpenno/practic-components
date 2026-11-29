import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  commandRun,
  publishedBuildCommand,
  publishedPackagePack,
  publishedPackagesRead,
  publishedReleaseReady,
} from './published-packages.ts'

// Stages each release-ready package whose version the registry does not have yet (npm staged publishing,
// https://docs.npmjs.com/staged-publishing), to be reviewed and approved with `npm stage list`, `npm stage view <id>`
// and `npm stage approve <id>` before it goes public. Bun packs the tarball, writing the `workspace:` and `catalog:`
// versions out, which npm would ship as they are; npm stages that tarball from a folder outside the repository, whose
// Bun `devEngines` it refuses. This repository never publishes: `bun run release:publish` runs `bun run check:release`
// and a dry run here, and the repository the packages are synced to (`script-sync-repo-pkgs.ts`) stages them with
// `bun run release:publish-sync`, which runs no checks of its own.
// Usage: [DRY=1 | TAGS=1] bun publish.ts:
// - no options: stages what the registry lacks, without tagging, since a staged version may still be rejected;
// - TAGS=1: stages nothing, and tags `<name>@<version>` each version the registry has, once approved: the tag the API
//   bump check compares the next release with. Both repositories run it, since it asks only the registry;
// - DRY=1: packs each package as it would be staged, without asking the registry, staging or tagging, and prints the
//   tarball's path for review.

const root = path.dirname(fileURLToPath(import.meta.resolve('@root/package.json')))
// read straight from the environment rather than through the browser harness's `option`, so this script needs only
// `published-packages.ts` in a repository the packages are synced to, which has no browser verification
const dry = import.meta.env.DRY === '1'
const tags = import.meta.env.TAGS === '1'

/**
 * Tags the repository's current commit as a package's release, unless the tag exists already, so a run repeated after
 * a failure, or a dry run that tagged before the publish, leaves the tags it made as they are.
 *
 * @param tag - The release's tag, `<name>@<version>`.
 * @returns Whether the tag was made now.
 */
const tagCreate = (tag: string) => {
  if (commandRun(['git', 'tag', '--list', tag], root).trim()) return false
  commandRun(['git', 'tag', tag], root)
  return true
}

/**
 * Tags a package's release and says so.
 *
 * @param release - The release, `<name>@<version>`.
 * @param done - What happened to it, such as `published`.
 */
const tagReport = (release: string, done: string) =>
  console.log(`${release} ${done}, ${tagCreate(release) ? 'tagged' : 'tag there already'}`)

const packages = publishedPackagesRead(root)
// only tagging packs nothing
const packing = dry || !tags
// packing skips each package's `prepack` build, so build them first, through turbo's cache
if (packing) commandRun(publishedBuildCommand, root)
// outside the repository, so npm reads no `devEngines`
const staging = packing ? mkdtempSync(path.join(tmpdir(), 'practic-publish-')) : ''
// in the ready list's order, the order to approve them in, so each package's dependencies are on the registry before it
for (const published of publishedReleaseReady.flatMap((folder) => packages.filter((item) => item.folder === folder))) {
  const { name, version } = published.manifest
  const release = `${name}@${version}`
  if (dry) {
    console.log(`${release} packed (dry run): ${publishedPackagePack(published, staging)}`)
    continue
  }
  const onRegistry = (await fetch(`https://registry.npmjs.org/${name.replace('/', '%2F')}/${version}`)).ok
  if (tags) {
    if (onRegistry) tagReport(release, 'is on the registry')
    else console.log(`${release} is not on the registry yet (staged but not approved?), not tagged`)
    continue
  }
  if (onRegistry) {
    console.log(`${release} is on the registry already`)
    continue
  }
  // scoped packages are private by default on their first publish
  const tarball = publishedPackagePack(published, staging)
  console.log(commandRun(['npm', 'stage', 'publish', tarball, '--access', 'public'], staging).trim())
  console.log(`${release} staged: review and approve it, then run \`bun run release:tag\``)
}

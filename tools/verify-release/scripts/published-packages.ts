import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'

// The packages the repository publishes, read and packed as npm would ship them: shared by the release checks and by
// verify-readmes, which installs the tarballs in an app outside the monorepo.

const schemaDependencies = z.record(z.string(), z.string()).default({})

/** The fields of a package's `package.json` the checks read. */
export const schemaPublishedManifest = z.object({
  name: z.string(),
  version: z.string(),
  exports: z.record(z.string(), z.union([z.string(), z.object({ types: z.string().optional(), import: z.string().optional() })])).default({}),
  dependencies: schemaDependencies,
  peerDependencies: schemaDependencies,
  /** Marks peers an app may leave out, such as the UI library only one entry uses. */
  peerDependenciesMeta: z.record(z.string(), z.object({ optional: z.boolean().optional() })).default({}),
  devDependencies: schemaDependencies,
})

/**
 * The packages made ready for release so far, by folder, in the order they publish: each after the packages it
 * depends on. The others join as their round brings them up to the checks.
 */
export const publishedReleaseReady = ['persist', 'bui', 'passkey', 'force-directed', 'bui-theme-editor', 'tsconfig-builder']

/** A package's `package.json`, as far as the checks read it. */
export type PublishedManifest = z.infer<typeof schemaPublishedManifest>

/** A package the repository publishes. */
export type PublishedPackage = {
  /** Its folder under `packages`, such as `bui`. */
  folder: string
  /** Absolute folder of the package. */
  packageRoot: string
  /** Its `package.json` in the repository, before packing replaces workspace and catalog versions. */
  manifest: PublishedManifest
}

/**
 * Runs a command to completion, throwing with its output when it fails.
 *
 * @param command - Command and arguments.
 * @param cwd - Folder to run it in.
 * @returns What the command printed.
 */
export function commandRun(command: string[], cwd: string) {
  const result = Bun.spawnSync(command, { cwd, stdout: 'pipe', stderr: 'pipe' })
  const output = `${result.stdout.toString()}${result.stderr.toString()}`
  if (result.exitCode !== 0) throw new Error(`${command.join(' ')} failed in ${cwd}:\n${output}`)
  return output
}

/**
 * Lists the packages the repository publishes: every folder of `packages` with a manifest, except the template.
 *
 * @param root - Absolute repository root.
 */
export function publishedPackagesRead(root: string): PublishedPackage[] {
  const packagesRoot = path.join(root, 'packages')
  return readdirSync(packagesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== '_template' && existsSync(path.join(packagesRoot, entry.name, 'package.json')))
    .map((entry) => {
      const packageRoot = path.join(packagesRoot, entry.name)
      const manifest = schemaPublishedManifest.parse(JSON.parse(readFileSync(path.join(packageRoot, 'package.json'), 'utf8')))
      return { folder: entry.name, packageRoot, manifest }
    })
}

/**
 * Packs a built package as `npm publish` would ship it, with workspace and catalog versions replaced. The package's
 * `prepack` build is skipped: callers build the repository first, through turbo's cache.
 *
 * @param published - Package to pack.
 * @param destination - Absolute folder the tarball is written to.
 * @returns Absolute path of the tarball.
 */
export function publishedPackagePack(published: PublishedPackage, destination: string) {
  commandRun(['bun', 'pm', 'pack', '--ignore-scripts', '--destination', destination], published.packageRoot)
  const { name, version } = published.manifest
  return path.join(destination, `${name.replace('@', '').replace('/', '-')}-${version}.tgz`)
}

/**
 * Builds every published package, and nothing else: the checks read their `dist`, and the apps would only add time and
 * the settings their own builds need.
 */
export const publishedBuildCommand = ['bunx', 'turbo', 'run', 'build', '--filter=./packages/*']

/**
 * Whether a built entry is a client module: its code opens with the `'use client'` directive, in either quote, as the
 * library build writes it and minifiers rewrite it. Server code, and server components, must not run it.
 *
 * @param code - The entry's built code.
 */
export const publishedIsClientEntry = (code: string) => /^\s*['"]use client['"]/.test(code)

/**
 * The lowest version a peer range allows, for the ranges the packages write (`^1.9.0`, `~19.0.0`, `19.0.0`): what an
 * app may install at the least, and so what the packages are tested against beside the latest.
 *
 * @param range - A peer range.
 */
export function publishedRangeFloor(range: string) {
  const floor = /^[\^~]?(\d+\.\d+\.\d+)$/.exec(range)?.[1]
  if (!floor) throw new Error(`No lowest version for the range "${range}": write it as ^x.y.z, ~x.y.z or x.y.z`)
  return floor
}


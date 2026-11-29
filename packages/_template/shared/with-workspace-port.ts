import { workspaceInfoFromRoot } from './workspace-info.ts'

// Runs a command with `PORT` set to the port `workspace-info.ts` gives the package or app in the working directory, for
// servers that take their port from the environment rather than from a shared config, such as `next dev` and
// `http-server`. A `PORT` already set wins. Usage, from a package script: `bun <path>/with-workspace-port.ts next dev`

const command = Bun.argv.slice(2)
if (command.length === 0) throw new Error('Usage: bun with-workspace-port.ts <command> [...args]')

const port = process.env.PORT || String(workspaceInfoFromRoot(process.cwd()).port)
const child = Bun.spawn(command, { env: { ...process.env, PORT: port }, stdio: ['inherit', 'inherit', 'inherit'] })

// turbo and the terminal stop the wrapper; the server it started stops with it
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill(signal))

process.exitCode = await child.exited

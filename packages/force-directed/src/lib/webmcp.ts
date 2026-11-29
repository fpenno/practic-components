// WebMCP (https://webmachinelearning.github.io/webmcp/), a W3C Community Group draft that TypeScript's DOM library
// does not declare yet. Only the members this package and its checks use are declared. Unlike the global
// `document.modelContext` in `src/types/webmcp.d.ts`, these types are published, since the nodes graph's tools return
// them.
import type { JsonObject } from '@practic/bui/lib'
import type { PersistValue } from '@practic/bui/persist'

/** Hints an agent reads about what calling a tool does. */
export interface ModelContextToolAnnotations {
  readOnlyHint?: boolean
  untrustedContentHint?: boolean
  consequentialHint?: boolean
}

/** A tool a page offers to agents. The browser parses the agent's arguments from JSON, validated against `inputSchema`. */
export interface ModelContextTool {
  name: string
  title?: string
  description: string
  /** JSON Schema of the arguments object. */
  inputSchema?: JsonObject
  /** Runs the tool; the browser serializes the returned value to JSON for the agent. */
  execute: (input: JsonObject, options: { signal: AbortSignal }) => PersistValue | Promise<PersistValue>
  annotations?: ModelContextToolAnnotations
}

export interface ModelContextRegisterToolOptions {
  /** Unregisters the tool when aborted. */
  signal?: AbortSignal
  exposedTo?: string[]
}

/** A registered tool as the browser lists it to callers. */
export interface ModelContextRegisteredTool {
  name: string
  description: string
}

export interface ModelContext extends EventTarget {
  /** Rejects with an `AbortError` when `options.signal` aborts before registration finishes. */
  registerTool(tool: ModelContextTool, options?: ModelContextRegisterToolOptions): Promise<void>
  getTools(): Promise<ModelContextRegisteredTool[]>
  /** Resolves to the tool's result serialized as JSON. */
  executeTool(tool: ModelContextRegisteredTool, input?: JsonObject): Promise<string>
}

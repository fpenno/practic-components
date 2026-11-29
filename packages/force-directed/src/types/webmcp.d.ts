// WebMCP's entry point on the document, which browsers without it leave unset. Its types live in `src/lib/webmcp.ts`.
import type { ModelContext } from '@/lib/webmcp'

declare global {
  interface Document {
    readonly modelContext?: ModelContext
  }
}

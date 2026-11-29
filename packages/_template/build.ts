import { buildLibrary } from '@root/packages/_template/shared/build-library.ts'

await buildLibrary({ packageRoot: import.meta.dirname })

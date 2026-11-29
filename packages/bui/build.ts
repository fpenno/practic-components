import { cp } from 'node:fs/promises'
import { buildLibrary } from '@root/packages/_template/shared/build-library.ts'
import path from 'node:path'

const root = import.meta.dirname

await buildLibrary({ packageRoot: root })
await cp(path.join(root, 'src/components/base-ui/themes'), path.join(root, 'dist/base-ui/themes'), { recursive: true })
// the logos are published as files, so apps and other packages use them from here rather than keeping copies
await cp(path.join(root, 'src/assets'), path.join(root, 'dist/assets'), { recursive: true })

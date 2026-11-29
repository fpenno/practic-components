// imported by path from the package: Vite bundles its config without the tsconfig `@root` path
import { demoViteConfig } from '../_template/shared/vite-config.ts'

export default demoViteConfig({ packageRoot: import.meta.dirname })

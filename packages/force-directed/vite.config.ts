// imported by path from the package: Vite bundles its config without the tsconfig `@root` path
import { demoViteConfig } from '../_template/shared/vite-config.ts'

export default demoViteConfig({
  packageRoot: import.meta.dirname,
  overrides: {
    resolve: {
      // the examples import the package by its name, which the tsconfig maps to source; without the mapping, Vite took
      // the name through package.json to the previous `dist`, and the build inlined its own stale output
      tsconfigPaths: true,
    },
  },
})

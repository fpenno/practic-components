// imported by path from the package: Vite bundles its config without the tsconfig `@root` path
import { demoViteConfig, packageSourceAliases } from '../_template/shared/vite-config.ts'
import packageJson from './package.json' with { type: 'json' }

export default demoViteConfig({
  packageRoot: import.meta.dirname,
  // the README examples the demo renders import the package by name; resolved to source, the demo and the package
  // share one copy of the device's passkey list
  overrides: { resolve: { alias: packageSourceAliases({ packageRoot: import.meta.dirname, packageJson }) } },
})

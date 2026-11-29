// imported by path from the package: ESLint loads its config without the tsconfig `@root` path
import { eslintConfig } from '../_template/shared/eslint-config.ts'

export default eslintConfig({
  packageRoot: import.meta.dirname,
  overrides: [{ files: ['**/*.{ts,tsx,mts,cts}'], rules: { '@eslint-react/no-array-index-key': 'off' } }],
})

import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import eslintReact from '@eslint-react/eslint-plugin'
import type { ESLint } from 'eslint'
import { configOverride, type ConfigOverrides } from './overrides.ts'

type EslintConfig = ReturnType<typeof defineConfig>

export type EslintConfigProps = {
  /** Absolute folder of the package, whose tsconfig the type-aware rules read. */
  packageRoot: string
  /**
   * Config objects added after the shared ones, so theirs win as ESLint's flat config cascades (such as an extra
   * `ignores` or a rule switched off), or a function given the shared config that returns the one to use.
   */
  overrides?: ConfigOverrides<EslintConfig>
}

/**
 * The ESLint config every package shares: type-aware TypeScript rules and the React and React Hooks rules.
 *
 * @param props - ESLint config props.
 * @param props.packageRoot - Absolute folder of the package.
 * @param props.overrides - The package's own config objects.
 */
export function eslintConfig({ packageRoot, overrides }: EslintConfigProps) {
  const shared = defineConfig(
    // 1. Globally ignored paths
    {
      ignores: ['dist', 'docs', 'out', 'node_modules', 'build', '.next'],
    },

    // 2. Base recommended configuration
    js.configs.recommended,

    // 3. React and TypeScript targeted configurations
    {
      files: [tseslint.globs.ts], // Uses built-in typescript globs matching **/*.{mts,ts,cts,tsx}
      extends: [...tseslint.configs.recommendedTypeChecked], // Strongly typed rules
      plugins: {
        // React Hooks includes nested flat presets that ESLint's Plugin type cannot currently represent.
        'react-hooks': reactHooks as unknown as ESLint.Plugin,
        '@eslint-react': eslintReact,
      },
      languageOptions: {
        parser: tseslint.parser,
        parserOptions: {
          // Uses your tsconfig.json to allow type-aware lint rules
          projectService: true,
          tsconfigRootDir: packageRoot,
        },
      },
      rules: {
        // Core hooks rules
        ...reactHooks.configs.recommended.rules,

        // Modern React rules
        ...eslintReact.configs['recommended-typescript'].rules,

        // Custom Project Overrides
        '@eslint-react/no-missing-key': 'error',
        '@eslint-react/exhaustive-deps': 'off',
        '@eslint-react/rules-of-hooks': 'off',
        '@typescript-eslint/no-namespace': 'off',
        '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      },
    },
  )
  return configOverride(shared, overrides, (base, own) => [...base, ...own])
}

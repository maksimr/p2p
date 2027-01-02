import js from '@eslint/js'
import stylistic from '@stylistic/eslint-plugin'
import { defineConfig, globalIgnores } from 'eslint/config'
import { importX } from 'eslint-plugin-import-x'
import tseslint from 'typescript-eslint'
import { oneComponentOrHook } from './scripts/eslint/react/oneComponentOrHook.ts'

export default defineConfig(
  globalIgnores(['dist/', 'playwright-report/', 'test-results/', '**/*.module.css.d.ts']),
  js.configs.recommended,
  stylistic.configs.customize({ braceStyle: '1tbs', quoteProps: 'as-needed' }),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommended],
    plugins: { 'import-x': importX, local: { rules: { 'one-component-or-hook': oneComponentOrHook } } },
    settings: { 'import-x/extensions': ['.ts', '.tsx'] },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { args: 'all' }],
      'import-x/extensions': ['error', 'ignorePackages', { checkTypeImports: true }],
      'import-x/no-unused-modules': ['error', { unusedExports: true, src: ['src', 'e2e', 'scripts'] }],
      'local/one-component-or-hook': 'error',
    },
  },
  {
    files: ['**/*.spec.*'],
    rules: {
      'no-restricted-syntax': ['error', { selector: 'Program', message: 'Name test files *.test.ts instead of *.spec.*.' }],
    },
  },
  {
    linterOptions: { noInlineConfig: true },
    rules: {
      '@stylistic/arrow-parens': ['error', 'as-needed'],
      '@stylistic/jsx-one-expression-per-line': ['error', { allow: 'single-line' }],
      '@stylistic/member-delimiter-style': ['error', { multiline: { delimiter: 'none' } }],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
      eqeqeq: 'error',
      'no-duplicate-imports': 'error',

      complexity: ['error', 15],
      'max-depth': ['error', 3],
      'max-params': ['error', 3],
      'max-statements': ['error', 30],
      'no-else-return': 'error',
      'no-nested-ternary': 'error',
      'no-unneeded-ternary': 'error',
      'no-useless-return': 'error',

      'no-unreachable': 'error',
      'no-unreachable-loop': 'error',
    },
  },
)

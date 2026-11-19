// ESLint — TypeScript checks and server-safe app/lib import boundaries.
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      '.agent-runs/**',
      'test-results/**',
      'playwright-report/**',
      'References/**',
      '3DModels/**',
      'backend/**',
      'frontend/**',
      'frontend-ui/**',
      'database/**',
      'concepts/**',
      'screens/**',
      'public/**',
      'docs/**',
      'next.config.mjs',
      'postcss.config.mjs',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: [
      'lib/**/*.ts',
      'scripts/**/*.ts',
      'tests/**/*.ts',
      'app/**/*.{ts,tsx}',
      'vitest.config.ts',
    ],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': 'off',
    },
  },
  {
    files: ['app/**/*.{ts,tsx}', 'lib/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'three',
              message: 'Server-safe app/lib modules must not import three.js.',
            },
          ],
          patterns: [
            {
              group: ['three/*'],
              message: 'Server-safe app/lib modules must not import three.js subpaths.',
            },
          ],
        },
      ],
    },
  },
)

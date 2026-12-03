import { existsSync, readdirSync } from 'node:fs';
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import importX from 'eslint-plugin-import-x';
import tseslint from 'typescript-eslint';

const useProps =
  'Pass data in as props. Load it outside the presentational component.';

const featuresDirectory = new URL('./src/features/', import.meta.url);
const features = existsSync(featuresDirectory)
  ? readdirSync(featuresDirectory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];

const zones = [
  {
    target: './src',
    from: './src/pages',
    message:
      'Move the code you need out of pages/ and import it from its new location.',
  },
  {
    target: './src/shared',
    from: './src/features',
    message: 'Move the code you need into shared/ and import it from there.',
  },
  ...features.flatMap((feature) => [
    {
      target: `./src/features/${feature}`,
      from: './src/features',
      except: [`./${feature}`],
      message:
        'Move code used by both features into shared/ and import it from there.',
    },
    {
      target: `./src/features/${feature}/presentation`,
      from: [`./src/features/${feature}/data`, './src/content'],
      message: useProps,
    },
  ]),
];

export default defineConfig(
  globalIgnores(['.astro/', 'dist/', 'playwright-report/', 'test-results/']),
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
    },
  },
  {
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: { console: 'readonly', process: 'readonly', URL: 'readonly' },
    },
  },
  {
    files: ['src/**/*.astro'],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ['src/**/*.{ts,astro}', 'tests/**/*.ts'],
    ignores: ['**/*.astro/*.ts'],
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true },
      ],
    },
  },
  ...astro.configs.recommended,
  {
    files: ['src/**/*.{astro,js,ts}'],
    rules: {
      complexity: ['error', 10],
      'max-lines': [
        'error',
        { max: 250, skipBlankLines: true, skipComments: true },
      ],
      'max-lines-per-function': [
        'error',
        { max: 50, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['**/*.astro/*.ts'],
    rules: {
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: ['function', 'parameter'],
          format: ['camelCase'],
          leadingUnderscore: 'allow',
        },
        { selector: 'variable', format: ['camelCase', 'UPPER_CASE'] },
        { selector: 'typeLike', format: ['PascalCase'] },
      ],
    },
  },
  {
    files: ['src/**/*.ts', 'tests/**/*.ts'],
    ignores: ['**/*.astro/*.ts'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['src/**/*.{astro,js,ts}'],
    plugins: { 'import-x': importX },
    settings: {
      'import-x/resolver': {
        node: { extensions: ['.js', '.ts', '.astro', '.json'] },
      },
    },
    rules: {
      'import-x/no-restricted-paths': [
        'error',
        { basePath: import.meta.dirname, zones },
      ],
    },
  },
  {
    files: ['src/**/*.{astro,js,ts}'],
    ignores: ['src/features/*/data/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'astro:content',
              message:
                'Move the content lookup into the feature’s data/ folder.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        {
          checkGlobalObject: true,
          globals: [
            {
              name: 'fetch',
              message: 'Move the request into the feature’s data/ folder.',
            },
            {
              name: 'XMLHttpRequest',
              message: 'Move the request into the feature’s data/ folder.',
            },
          ],
        },
      ],
    },
  },
);

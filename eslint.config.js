import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const outsideData = 'Only the data layer reaches the network and the storage.';

/**
 * The libraries that the project does without. The rule marks the restriction more than it
 * guarantees it: it only knows the usual ones, and a CSS framework like Tailwind is not imported.
 */
const forbiddenLibraries = [
  {
    group: ['styled-components', '@emotion/*'],
    message: 'The styles go in CSS Modules.',
  },
  {
    group: [
      '@mui/*',
      '@chakra-ui/*',
      '@mantine/*',
      '@radix-ui/*',
      'radix-ui',
      '@headlessui/*',
      'antd',
      'bootstrap',
      'react-bootstrap',
    ],
    message: 'The components are written from scratch.',
  },
  {
    group: [
      'redux',
      'react-redux',
      '@reduxjs/*',
      'zustand',
      'jotai',
      'recoil',
      'valtio',
      'mobx',
      'mobx-react',
      'mobx-react-lite',
    ],
    message: 'The shared state goes in contexts of React.',
  },
];

export default defineConfig([
  globalIgnores([
    'dist',
    'build',
    '.react-router',
    '.vercel',
    'playwright-report',
    'test-results',
    '.lighthouseci',
    '.agents',
    '.claude',
  ]),
  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.strict],
  },

  // The layers: what each one may import.
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: 'tsconfig.app.json' } },
      'boundaries/elements': [
        'domain',
        'data',
        'ui',
        'routes',
        'observability',
        'test',
      ].map((type) => ({
        type,
        pattern: `src/${type}`,
        partialMatch: false,
      })),
      'boundaries/files': [
        {
          category: 'entry',
          pattern: ['src/root.tsx', 'src/routes.ts', 'src/entry.server.tsx'],
        },
        { category: 'test', pattern: 'src/**/*.test.{ts,tsx}' },
        { category: 'data-hook', pattern: 'src/data/use*.ts' },
        { category: 'data-server', pattern: 'src/data/*.server.ts' },
      ],
    },
    rules: {
      'boundaries/no-unknown-files': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkAllOrigins: true,
          checkUnknownLocals: true,
          policies: [
            {
              from: { element: { type: 'data' } },
              allow: {
                to: [
                  { element: { type: 'domain' } },
                  { element: { type: 'observability' } },
                ],
              },
            },
            {
              from: { element: { type: 'ui' } },
              allow: {
                to: [
                  { element: { type: 'domain' } },
                  { element: { type: 'observability' } },
                  {
                    element: { type: 'data' },
                    file: { categories: 'data-hook' },
                  },
                ],
              },
            },
            {
              from: [
                { element: { types: ['data', 'ui', 'routes', 'test'] } },
                { file: { categories: ['entry', 'test'] } },
              ],
              allow: { to: { module: { origin: ['external', 'core'] } } },
            },
            {
              from: [
                { file: { categories: 'entry' } },
                { element: { type: 'routes' } },
              ],
              allow: { to: { element: { types: ['ui', 'domain'] } } },
            },
            {
              from: { element: { type: 'routes' } },
              allow: {
                to: {
                  element: { type: 'data' },
                  file: { categories: 'data-server' },
                },
              },
            },
            {
              from: { file: { categories: 'test' } },
              allow: { to: { element: { type: 'test' } } },
            },
            {
              from: { element: { type: 'test' } },
              allow: { to: { element: { types: ['ui', 'routes'] } } },
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/{domain,ui,routes}/**/*.{ts,tsx}'],
    // Without declaring them, the rule does not look inside window.fetch or self.fetch.
    languageOptions: { globals: { window: 'readonly', self: 'readonly' } },
    rules: {
      'no-restricted-globals': [
        'error',
        {
          checkGlobalObject: true,
          globalObjects: ['window', 'self'],
          globals: [
            'fetch',
            'XMLHttpRequest',
            'localStorage',
            'sessionStorage',
            'indexedDB',
          ].map((name) => ({ name, message: outsideData })),
        },
      ],
    },
  },

  // Code conventions: the ones a linter cannot check are in docs/conventions.md.
  {
    files: ['src/**/*.{ts,tsx}', 'e2e/**/*.ts'],
    rules: {
      'no-restricted-exports': [
        'error',
        {
          restrictDefaultExports: {
            direct: true,
            named: true,
            defaultFrom: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'vitest', importNames: ['it'], message: 'Use test.' },
          ],
          patterns: forbiddenLibraries,
        },
      ],
    },
  },
  {
    // React Router reads the default export of these files.
    files: [
      'src/{root,entry.server}.tsx',
      'src/routes.ts',
      'src/routes/**/*.{ts,tsx}',
    ],
    rules: { 'no-restricted-exports': 'off' },
  },
  {
    files: ['src/**/index.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program',
          message: 'Import each file by its path, without an index.',
        },
      ],
    },
  },
  {
    files: ['src/{domain,data,ui,routes,observability}/**/*.{ts,tsx}'],
    ignores: ['src/observability/report.ts', '**/*.test.{ts,tsx}'],
    rules: { 'no-console': 'error' },
  },
]);

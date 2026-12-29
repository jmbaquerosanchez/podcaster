import { reactRouter } from '@react-router/dev/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import vercel from './vercel.json' with { type: 'json' };

/** They ask the server of the app for its pages. */
const serverTests = 'src/routes/**/*.test.ts';

export default defineConfig({
  // The plugin of React Router does not work inside Vitest.
  plugins: [!process.env.VITEST && reactRouter(), previewWithVercelHeaders()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Apart, because it changes less than the app, and the browser keeps it longer.
            {
              name: 'react',
              test: /\/node_modules\/(react|react-dom|react-router|scheduler)\//,
              priority: 1,
            },
            // What several routes share, in one file. By default there is one for each combination
            // of routes: tiny files that compress worse, and one more request each.
            { name: 'shared', test: /\/src\/ui\//, minShareCount: 2 },
          ],
        },
      },
    },
  },
  test: {
    restoreMocks: true,
    unstubEnvs: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'browser',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [serverTests],
          setupFiles: ['src/test/guards.ts', 'src/test/setup.ts'],
        },
      },
      {
        // Without a simulated browser, so that code that needs one fails like in the real server.
        extends: true,
        test: {
          name: 'server',
          environment: 'node',
          include: [serverTests],
          globalSetup: ['src/test/buildServer.ts'],
          setupFiles: ['src/test/guards.ts'],
        },
      },
    ],
  },
});

/** Makes `vite preview` send the headers of vercel.json, so that the browser tests check what is deployed. */
export function previewWithVercelHeaders(): Plugin {
  // Vercel has its own syntax for a source. The ones in vercel.json are also regular expressions.
  const matches = (source: string, url = '/') =>
    new RegExp(`^${source}$`).test(url.replace(/\?.*/, ''));

  return {
    name: 'preview-with-vercel-headers',
    configurePreviewServer({ middlewares }) {
      middlewares.use((req, res, next) => {
        for (const { source, headers } of vercel.headers) {
          if (!matches(source, req.url)) continue;
          for (const { key, value } of headers) res.setHeader(key, value);
        }
        next();
      });
    },
  };
}

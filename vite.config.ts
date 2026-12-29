import { reactRouter } from '@react-router/dev/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import vercel from './vercel.json' with { type: 'json' };

export default defineConfig({
  // The plugin of React Router does not work inside Vitest.
  plugins: [!process.env.VITEST && reactRouter(), previewWithVercelHeaders()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
    unstubEnvs: true,
  },
});

/** Makes `vite preview` send the headers of vercel.json, so that the browser tests check what is deployed. */
function previewWithVercelHeaders(): Plugin {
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

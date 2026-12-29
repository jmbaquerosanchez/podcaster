import type { AddressInfo } from 'node:net';
import { test as base, expect } from '@playwright/test';
import { createRequestListener } from '@react-router/node';
import { getResponse, type RequestHandler } from 'msw';
import type { ServerBuild } from 'react-router';
import { preview } from 'vite';
import { handlers } from '../src/test/handlers';
import { previewWithVercelHeaders } from '../vite.config';

interface Fixtures {
  /** A test that provokes an error on purpose turns it off with `test.use()`. */
  cleanConsole: boolean;
  consoleGuard: undefined;
  network: {
    /** Adds responses for the current test, like `server.use()` of MSW. */
    use: (...added: RequestHandler[]) => void;
  };
}

interface WorkerFixtures {
  appUrl: string;
}

/**
 * Every browser test fails if it writes to the console or makes a request without a fixed response.
 * The same goes for the server of the app.
 */
export const test = base.extend<Fixtures, WorkerFixtures>({
  /**
   * The build of the app, served inside this process, where a test can decide what Apple answers to
   * the server. Each worker has its own and runs one test at a time, so the tests do not mix their
   * responses.
   */
  appUrl: [
    // Playwright reads from the first parameter which fixtures it needs.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      const { href } = new URL('../build/server/index.js', import.meta.url);
      const build = (await import(href)) as ServerBuild;
      const server = await preview({
        // Without the plugin of React Router, which also here rewrites its types, and the workers
        // would step on each other.
        configFile: false,
        appType: 'custom',
        build: { outDir: 'build/client' },
        preview: { port: 0 },
        plugins: [
          previewWithVercelHeaders(),
          {
            name: 'pages',
            configurePreviewServer: (server) => () => {
              server.middlewares.use(createRequestListener({ build }));
            },
          },
        ],
      });
      const { port } = server.httpServer.address() as AddressInfo;

      await use(`http://localhost:${String(port)}`);

      await server.close();
    },
    { scope: 'worker' },
  ],

  baseURL: async ({ appUrl }, use) => {
    await use(appUrl);
  },

  cleanConsole: [true, { option: true }],

  consoleGuard: [
    async ({ context, cleanConsole }, use) => {
      const messages: string[] = [];
      context.on('console', (message) => {
        messages.push(`${message.type()}: ${message.text()}`);
      });
      context.on('weberror', (webError) => {
        messages.push(`uncaught: ${webError.error().message}`);
      });
      const { error, warn } = console;
      console.error = console.warn = (...message: unknown[]) => {
        messages.push(`server: ${message.join(' ')}`);
      };

      await use(undefined);

      Object.assign(console, { error, warn });
      if (cleanConsole) {
        expect(messages, 'messages in the console').toEqual([]);
      }
    },
    { auto: true },
  ],

  network: [
    async ({ context, baseURL }, use) => {
      const currentHandlers = [...handlers];
      const unansweredRequests: string[] = [];

      async function answer(request: Request) {
        const response = await getResponse(currentHandlers, request);
        if (!response) {
          unansweredRequests.push(`${request.method} ${request.url}`);
        }
        return response;
      }

      // The requests of the browser.
      await context.route(
        (url) => url.origin !== baseURL,
        async (route) => {
          const method = route.request().method();
          const url = route.request().url();
          const response = await answer(new Request(url, { method }));
          if (!response) {
            await route.abort();
            return;
          }
          await route.fulfill({
            status: response.status,
            headers: Object.fromEntries(response.headers),
            body: Buffer.from(await response.arrayBuffer()),
          });
        },
      );

      // The requests of the server.
      const realFetch = globalThis.fetch;
      globalThis.fetch = async (input, init) => {
        const response = await answer(new Request(input, init));
        if (!response) throw new TypeError('fetch failed');
        return response;
      };

      await use({
        use: (...added) => {
          currentHandlers.unshift(...added);
        },
      });

      globalThis.fetch = realFetch;
      expect(unansweredRequests, 'requests without a fixed response').toEqual(
        [],
      );
    },
    { auto: true },
  ],
});

export { expect };

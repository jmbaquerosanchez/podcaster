import { createRequestHandler, type ServerBuild } from 'react-router';

/** Apart from build, so that the tests do not change what `npm run preview` serves. */
export const buildDirectory = 'node_modules/.tmp/test-build';

/** Asks the server of the app for a page, as if a browser had opened `path`. */
export async function requestPage(path: string) {
  const { href } = new URL(
    `../../${buildDirectory}/server/index.js`,
    import.meta.url,
  );
  const build = (await import(href)) as ServerBuild;
  const handleRequest = createRequestHandler(build, 'production');
  return handleRequest(new Request(new URL(path, 'http://localhost')));
}

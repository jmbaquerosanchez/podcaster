import { execFileSync } from 'node:child_process';
import { env, execPath } from 'node:process';
import { buildDirectory } from './requestPage';

/** Builds the app once, before the tests that ask its server for pages. */
export function setup() {
  execFileSync(
    execPath,
    ['node_modules/@react-router/dev/bin.js', 'build', '--logLevel', 'error'],
    {
      env: {
        ...env,
        // vite.config.ts leaves React Router out when it sees the variable of Vitest.
        VITEST: undefined,
        NODE_ENV: 'production',
        BUILD_DIRECTORY: buildDirectory,
      },
      // Its warnings are of React Router and always the same. If it fails, the error has them.
      stdio: 'pipe',
    },
  );
}

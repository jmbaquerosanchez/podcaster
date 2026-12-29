import { route, type RouteConfig } from '@react-router/dev/routes';

export default [
  route('assets/*', 'routes/missingAsset.ts'),
  // With the question mark, it also matches the main page.
  route('*?', 'routes/browserOnly.tsx'),
] satisfies RouteConfig;

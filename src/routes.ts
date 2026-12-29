import { index, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  route('assets/*', 'routes/missingAsset.ts'),
  // Apart from the others, which do not match it. The '*?' that would match both fails in Vercel.
  index('routes/main.tsx'),
  route('*', 'routes/browserOnly.tsx'),
] satisfies RouteConfig;

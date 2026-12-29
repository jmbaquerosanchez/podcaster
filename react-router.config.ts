import type { Config } from '@react-router/dev/config';
import { vercelPreset } from '@vercel/react-router/vite';

export default {
  appDirectory: 'src',
  buildDirectory: process.env.BUILD_DIRECTORY ?? 'build',
  // Vercel defines the variable while it builds. In the other builds, the preset would only change
  // where the server is left.
  presets: process.env.VERCEL ? [vercelPreset()] : [],
  // The browser gets all the routes at once: they are so few that asking for them later costs more.
  routeDiscovery: { mode: 'initial' },
} satisfies Config;

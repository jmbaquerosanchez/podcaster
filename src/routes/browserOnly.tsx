import { BrowserRoutes } from '../ui/BrowserRoutes';

/**
 * How long the CDN of Vercel keeps the page: an hour as fresh, another day while it asks for a new
 * one, and a week if the server fails. The browser asks the CDN every time.
 */
export function headers() {
  return {
    'Cache-Control':
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=604800',
  };
}

/** Having it, without a loader for the server, leaves the route out of what the server renders. */
export function clientLoader() {
  return null;
}

/** What the server renders in its place. */
export function HydrateFallback() {
  return null;
}

export default BrowserRoutes;

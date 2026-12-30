/** What the CDN of Vercel does with each answer. The browser asks the CDN every time. */
export const cachePolicy = {
  /** An hour as fresh, another day while it asks for a new one, and a week if the server fails. */
  page: {
    'Cache-Control':
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=604800',
  },
  /**
   * Five minutes, for what may be put right at any moment, like a page that does not exist yet. It
   * is enough for many visits in a row to cost a single request to Apple. Then the CDN asks again
   * before it answers, so nobody gets an old one.
   */
  brief: { 'Cache-Control': 'public, max-age=0, s-maxage=300' },
  /** For an error: if the CDN kept it, it would be seen long after Apple is back. */
  never: { 'Cache-Control': 'no-store' },
};

import { expect, test } from 'vitest';
import { requestPage } from '../test/requestPage';

test.for(['/does/not/exist', '/podcast', '/podcast/788236947/other'])(
  '%s is a page that says "Not found" with a 404, which the CDN keeps for five minutes',
  async (path) => {
    const response = await requestPage(path);

    expect(response.status).toBe(404);
    expect(response.headers.get('Cache-Control')).toBe(
      'public, max-age=0, s-maxage=300',
    );
    expect(await response.text()).toContain('Not found</h1>');
  },
);

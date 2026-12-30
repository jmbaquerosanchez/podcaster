import { delay, http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import topPodcasts from '../test/apple/topPodcasts.json' with { type: 'json' };
import { topPodcastsUrl } from '../test/handlers';
import { headTags } from '../test/headTags';
import { requestPage } from '../test/requestPage';
import { server } from '../test/server';

test('the page arrives with the 100 podcasts, in the same order as in Apple', async () => {
  const response = await requestPage('/');

  expect(response.status).toBe(200);
  const links = (await response.text()).matchAll(/href="\/podcast\/(\d+)"/g);
  expect([...links].map(([, id]) => id)).toEqual(
    topPodcasts.feed.entry.map(({ id }) => id.attributes['im:id']),
  );
});

test('the page arrives with its title and what the preview of a link shows', async () => {
  const description =
    'Browse the 100 most popular music podcasts and listen to their latest episodes.';

  expect(await headTags(await requestPage('/'))).toEqual([
    '<title>Top music podcasts | Podcaster</title>',
    `<meta name="description" content="${description}"/>`,
    '<meta property="og:title" content="Top music podcasts"/>',
    `<meta property="og:description" content="${description}"/>`,
  ]);
});

test('with a filter in the URL, the page arrives already filtered', async () => {
  const page = await (await requestPage('/?q=tiesto')).text();

  expect([...page.matchAll(/href="\/podcast\/(\d+)"/g)]).toHaveLength(1);
  expect(page).toMatch(/<input[^>]* value="tiesto"/);
});

// The page has its content from the server, and the browser asks for the data alone when it comes
// back to the view from another one.
describe.for([
  ['the page', '/'],
  ['the data alone', '/_root.data'],
] as const)('%s', ([, path]) => {
  test('does not carry the descriptions, which the view does not show', async () => {
    const response = await requestPage(path);

    const body = await response.text();
    expect(body).toContain('The Joe Budden Podcast');
    expect(body).not.toContain('Tune into Joe Budden and his friends');
  });

  test('is kept by the CDN, but not by the browser', async () => {
    const response = await requestPage(path);

    expect(response.headers.get('Cache-Control')).toBe(
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=604800',
    );
  });

  test('if Apple fails, is an error that nobody keeps, and the server logs it', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
    );

    const response = await requestPage(path);

    expect(response.status).toBe(500);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: expect.stringContaining('503') as string,
      }),
    );
  });
});

// React Router sends them as text/x-script, which Vercel does not compress: twice the weight.
test('the data alone travel with a type that the CDN compresses', async () => {
  const response = await requestPage('/_root.data');

  expect(response.headers.get('Content-Type')).toBe(
    'text/plain; charset=utf-8',
  );
});

test('if Apple does not answer in 5 seconds, it is an error that nobody keeps', async () => {
  const logged = vi.spyOn(console, 'error').mockReturnValue();
  const limit = new AbortController();
  const timeout = vi.spyOn(AbortSignal, 'timeout');
  timeout.mockReturnValue(limit.signal);
  server.use(
    http.get(topPodcastsUrl, async () => {
      limit.abort(new DOMException('Too late', 'TimeoutError'));
      await delay('infinite');
    }),
  );

  const response = await requestPage('/');

  expect(timeout).toHaveBeenCalledWith(5000);
  expect(response.status).toBe(500);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(logged).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: 'TimeoutError' }),
  );
});

test('if Apple fails, the page arrives with its heading and the sentence', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  server.use(
    http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
  );

  const page = await (await requestPage('/')).text();

  expect(page).toContain('Top music podcasts</h1>');
  expect(page).toContain('Something went wrong. Please try again later.');
});

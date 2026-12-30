import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import songExploder from '../test/apple/songExploder.json' with { type: 'json' };
import { podcastDetailRequest, topPodcastsUrl } from '../test/handlers';
import { headTags } from '../test/headTags';
import { requestPage } from '../test/requestPage';
import { server } from '../test/server';

const podcastPath = '/podcast/788236947';
const episodePath = '/podcast/788236947/episode/1000806471007';

/** The one of what is right, and the one of what may be put right at any moment. */
const anHour =
  'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=604800';
const fiveMinutes = 'public, max-age=0, s-maxage=300';

const sentence = 'Something went wrong. Please try again later.';

test('the page of a podcast arrives with its description and its episodes', async () => {
  const [, ...episodes] = songExploder.results;

  const page = await (await requestPage(podcastPath)).text();

  expect(page).toContain('Song Exploder is a podcast where musicians');
  const links = page.matchAll(/href="\/podcast\/788236947\/episode\/(\d+)"/g);
  expect([...links].map(([, id]) => id)).toEqual(
    episodes.map(({ trackId }) => String(trackId)),
  );
  expect(page).toContain(
    '<time dateTime="2026-12-16T15:00:00Z">16/12/2026</time>',
  );
});

test('the page of an episode arrives with its description, its audio and its podcast', async () => {
  const page = await (await requestPage(episodePath)).text();

  expect(page).toMatch(/<h1[^>]*>Hans Zimmer - Dune<\/h1>/);
  expect(page).toMatch(/<p[^>]*>Dune Part 3 comes out/);
  expect(page).toMatch(/<audio[^>]*SongExploder222-Dune-Reissue-Part1\.mp3/);
  expect(page).toContain('Song Exploder is a podcast where musicians');
});

describe('the title of a page and what the preview of a link shows', () => {
  const cover = `<meta property="og:image" content="${songExploder.results[0]?.artworkUrl600 ?? ''}"/>`;

  test('a podcast', async () => {
    const tags = await headTags(await requestPage(podcastPath));

    const description = 'content="Song Exploder is a podcast where musicians';
    expect(tags).toEqual([
      '<title>Song Exploder | Podcaster</title>',
      expect.stringContaining(`<meta name="description" ${description}`),
      '<meta property="og:title" content="Song Exploder"/>',
      expect.stringContaining(`<meta property="og:description" ${description}`),
      cover,
    ]);
  });

  test('a podcast out of the list, which has no description', async () => {
    const tags = await headTags(await requestPage('/podcast/1043486594'));

    expect(tags).toContain(
      '<meta name="description" content="Listen to the latest episodes of podcast – Opera that moves, by English Touring Opera."/>',
    );
  });

  test.for([
    [
      'in HTML, whose tags are not shown',
      '<p>Rock &amp; roll</p>\r\n<p>by <b>Queen</b></p>',
      'Rock &amp; roll by Queen',
    ],
    ['very long, which is cut', '🎵'.repeat(300), `${'🎵'.repeat(200)}…`],
    [
      'missing',
      undefined,
      'An episode of Song Exploder, by Hrishikesh Hirway.',
    ],
  ] as const)(
    'an episode with its description %s',
    async ([, description, shown]) => {
      const [podcast, first] = songExploder.results;
      server.use(
        http.get(podcastDetailRequest('788236947'), () =>
          HttpResponse.json({ results: [podcast, { ...first, description }] }),
        ),
      );

      expect(await headTags(await requestPage(episodePath))).toEqual([
        `<meta name="description" content="${shown}"/>`,
        '<meta property="og:title" content="Hans Zimmer - Dune"/>',
        `<meta property="og:description" content="${shown}"/>`,
        cover,
        '<title>Hans Zimmer - Dune | Podcaster</title>',
      ]);
    },
  );
});

test('the scripts of a description do not get to the page, not even among its data', async () => {
  const [podcast, first] = songExploder.results;
  const description = '<p>Hello<script>alert("from Apple")</script></p>';
  server.use(
    http.get(podcastDetailRequest('788236947'), () =>
      HttpResponse.json({ results: [podcast, { ...first, description }] }),
    ),
  );

  const page = await (await requestPage(episodePath)).text();

  expect(page).toContain('<p>Hello</p>');
  expect(page).not.toContain('from Apple');
});

// The page has its content from the server, and the browser asks for the data alone when it gets to
// the view from another one.
describe.for([
  ['the page of a podcast', podcastPath],
  ['the data of a podcast alone', `${podcastPath}.data`],
  ['the page of an episode', episodePath],
  ['the data of an episode alone', `${episodePath}.data`],
] as const)('%s', ([, path]) => {
  test('is kept by the CDN, but not by the browser', async () => {
    const response = await requestPage(path);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe(anHour);
  });

  test('if Apple fails, is an error that nobody keeps, and the server logs it', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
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

  // Otherwise, a failure of a moment would leave it without its description for an hour.
  test('if only the list fails, has no description, and the CDN keeps it for less time', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
    );

    const response = await requestPage(path);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe(fiveMinutes);
    const body = await response.text();
    expect(body).toContain('Hans Zimmer - Dune');
    expect(body).not.toContain('Song Exploder is a podcast where musicians');
  });
});

test.for([
  ['a podcast', podcastPath, 'Podcast'],
  ['an episode', episodePath, 'Episode'],
] as const)(
  'if Apple fails, the page of %s arrives with its heading and the sentence',
  async ([, path, heading]) => {
    vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );

    const page = await (await requestPage(path)).text();

    expect(page).toContain(`${heading}</h1>`);
    expect(page).toContain(sentence);
  },
);

describe.for([
  ['a podcast that does not exist', '/podcast/404'],
  ['an episode of a podcast that does not exist', '/podcast/404/episode/1'],
  ['an episode that is not among the latest', `${podcastPath}/episode/1`],
  ['a podcast whose identifier is not a number', '/podcast/song-exploder'],
] as const)('%s', ([, path]) => {
  test('is a page that says so with a 404, which the CDN keeps for five minutes', async () => {
    const response = await requestPage(path);

    expect(response.status).toBe(404);
    expect(response.headers.get('Cache-Control')).toBe(fiveMinutes);
    expect(await response.text()).toContain('Not found</h1>');
  });

  test('its data alone are also a 404', async () => {
    const response = await requestPage(`${path}.data`);

    expect(response.status).toBe(404);
    expect(response.headers.get('Cache-Control')).toBe(fiveMinutes);
  });
});

test('Apple is not asked for a podcast whose identifier is not a number', async () => {
  const request = vi.spyOn(globalThis, 'fetch');

  await requestPage('/podcast/song-exploder');

  expect(request).not.toHaveBeenCalled();
});

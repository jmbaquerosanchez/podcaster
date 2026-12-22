import { http, HttpResponse, type JsonBodyType } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import type { PodcastDetail } from '../domain/podcast';
import songExploder from '../test/apple/songExploder.json' with { type: 'json' };
import { podcastDetailRequest } from '../test/handlers';
import { server } from '../test/server';
import { cachedPodcastDetail, fetchPodcastDetail } from './podcastDetail';

const { signal } = new AbortController();
const [podcast, first, second] = songExploder.results;

test('turns the response from Apple into the podcast, its total of episodes and the latest ones', async () => {
  const detail = await fetchPodcastDetail('788236947', signal);

  expect(detail?.podcast).toEqual({
    id: '788236947',
    title: 'Song Exploder',
    author: 'Hrishikesh Hirway',
    imageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/05/7b/35/057b3588-c74c-0334-d8ef-c6b8166d4afc/mza_12324100546486323942.jpg/340x340bb.webp',
    fallbackImageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/05/7b/35/057b3588-c74c-0334-d8ef-c6b8166d4afc/mza_12324100546486323942.jpg/600x600bb.jpg',
  });
  expect(detail?.totalEpisodes).toBe(385);
  expect(detail?.episodes).toHaveLength(20);
  expect(detail?.episodes[0]).toEqual({
    id: '1000806471007',
    title: 'Hans Zimmer - Dune',
    description: expect.stringMatching(/^Dune Part 3 comes out/) as string,
    publishedAt: '2026-12-16T15:00:00Z',
    duration: 1_764_000,
    audioUrl:
      'https://dts.podtrac.com/redirect.mp3/tracking.swap.fm/track/sblTq32fyWAjsHzze2LG/pscrb.fm/rss/p/dovetail.prxu.org/93/660ecfea-98da-461b-9a4f-4452ae9e6ca4/SongExploder222-Dune-Reissue-Part1.mp3',
  });
  expect(detail?.episodes[1]?.title).toBe('Madison Cunningham - My Full Name');
});

test('an audio that Apple gives without HTTPS is asked for with it', async () => {
  const detail = await fetchPodcastDetail('1043486594', signal);

  expect(detail?.episodes[0]?.audioUrl).toBe(
    'https://perseupolis.com/ETOpodcastEpisode2.mp3',
  );
});

test('a podcast that does not exist has no detail, and it is not an error', async () => {
  expect(await fetchPodcastDetail('404', signal)).toBeUndefined();
});

test('the identifier of something that is not a podcast, like an album, has no detail', async () => {
  answerWith([{ wrapperType: 'collection', collectionId: 1440857781 }]);

  expect(await fetchPodcastDetail('788236947', signal)).toBeUndefined();
});

test('the podcast does not have to be the first result', async () => {
  answerWith([first, podcast]);

  const detail = await fetchPodcastDetail('788236947', signal);

  expect(detail?.podcast.title).toBe('Song Exploder');
  expect(titles(detail)).toEqual(['Hans Zimmer - Dune']);
});

test.for([
  ['collectionId', undefined],
  ['collectionName', ''],
  ['artistName', undefined],
  ['artworkUrl600', 'cover.png'],
  ['trackCount', undefined],
] as const)(
  'a podcast with a wrong %s is an error that says it',
  async ([field, wrong]) => {
    answerWith([{ ...podcast, [field]: wrong }, first]);

    await expect(fetchPodcastDetail('788236947', signal)).rejects.toThrow(
      `at ${field}`,
    );
  },
);

test('a response without results is an error that says which field is missing', async () => {
  answerWith(undefined);

  await expect(fetchPodcastDetail('788236947', signal)).rejects.toThrow(
    'at results',
  );
});

test('a response with an error status is an error that says which one', async () => {
  server.use(
    http.get(podcastDetailRequest('788236947'), () =>
      HttpResponse.json({}, { status: 503 }),
    ),
  );

  await expect(fetchPodcastDetail('788236947', signal)).rejects.toThrow('503');
});

test.for([
  ['trackId', undefined],
  ['trackName', ''],
  ['releaseDate', 'yesterday'],
  ['episodeUrl', undefined],
] as const)(
  'an episode with a wrong %s is discarded and logged, and the others are kept',
  async ([field, wrong]) => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    answerWith([podcast, { ...first, [field]: wrong }, second]);

    const detail = await fetchPodcastDetail('788236947', signal);

    expect(titles(detail)).toEqual(['Madison Cunningham - My Full Name']);
    expect(logged).toHaveBeenCalledOnce();
    const [error] = logged.mock.lastCall as [Error];
    expect(error.message).toContain(`at ${field}`);
  },
);

test.for([
  ['description', 'description', undefined],
  ['description', 'description', ''],
  ['duration', 'trackTimeMillis', undefined],
  ['duration', 'trackTimeMillis', 'long'],
  ['duration', 'trackTimeMillis', 0],
] as const)(
  'an episode is kept without its %s if its %s is %o',
  async ([absent, field, wrong]) => {
    answerWith([podcast, { ...first, [field]: wrong }]);

    const detail = await fetchPodcastDetail('788236947', signal);

    expect(titles(detail)).toEqual(['Hans Zimmer - Dune']);
    expect(detail?.episodes[0]).not.toHaveProperty(absent);
  },
);

describe('cache', () => {
  test('saves the detail for 24 hours, counted from the request and not from the response', async () => {
    vi.setSystemTime('2026-12-17T12:00:00Z');
    server.use(
      http.get(podcastDetailRequest('788236947'), () => {
        vi.setSystemTime('2026-12-17T12:00:30Z');
      }),
    );
    const detail = await fetchPodcastDetail('788236947', signal);

    vi.setSystemTime('2026-12-18T11:59:59Z');
    expect(cachedPodcastDetail('788236947')).toEqual(detail);

    vi.setSystemTime('2026-12-18T12:00:00Z');
    expect(cachedPodcastDetail('788236947')).toBeUndefined();
  });

  test('each podcast has its own entry', async () => {
    const songExploder = await fetchPodcastDetail('788236947', signal);
    expect(cachedPodcastDetail('1043486594')).toBeUndefined();

    const operaThatMoves = await fetchPodcastDetail('1043486594', signal);

    expect(cachedPodcastDetail('788236947')).toEqual(songExploder);
    expect(cachedPodcastDetail('1043486594')).toEqual(operaThatMoves);
  });

  test('a saved detail with an episode that is not valid does not count', async () => {
    const detail = await fetchPodcastDetail('788236947', signal);
    const key = 'podcaster:podcastDetail:788236947';
    const entry = JSON.parse(localStorage.getItem(key) ?? '{}') as object;
    const damaged = { ...detail, episodes: [{ title: 42 }] };

    localStorage.setItem(key, JSON.stringify({ ...entry, data: damaged }));

    expect(cachedPodcastDetail('788236947')).toBeUndefined();
  });
});

function titles(detail: PodcastDetail | undefined) {
  return detail?.episodes.map(({ title }) => title);
}

function answerWith(results: unknown) {
  server.use(
    http.get(podcastDetailRequest('788236947'), () =>
      HttpResponse.json({ results } as JsonBodyType),
    ),
  );
}

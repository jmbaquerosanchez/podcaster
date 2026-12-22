import { http, HttpResponse, type JsonBodyType } from 'msw';
import { expect, test, vi } from 'vitest';
import topPodcasts from '../test/apple/topPodcasts.json' with { type: 'json' };
import { topPodcastsUrl } from '../test/handlers';
import { server } from '../test/server';
import { cachedTopPodcasts, fetchTopPodcasts } from './topPodcasts';

const { signal } = new AbortController();
const [first, second] = topPodcasts.feed.entry;

test('turns the response from Apple into podcasts, in the same order', async () => {
  const podcasts = await fetchTopPodcasts(signal);

  expect(podcasts).toHaveLength(100);
  expect(podcasts[0]).toEqual({
    id: '1535809341',
    title: 'The Joe Budden Podcast',
    author: 'The Joe Budden Network',
    imageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/Podcasts113/v4/f2/21/fa/f221fabd-017f-5125-633b-f1fe4f39802a/mza_182995249085044287.jpg/340x340bb.webp',
    fallbackImageUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/Podcasts113/v4/f2/21/fa/f221fabd-017f-5125-633b-f1fe4f39802a/mza_182995249085044287.jpg/170x170bb.png',
    description:
      'Tune into Joe Budden and his friends. Follow along the crazy adventures of these very random friends.',
  });
});

test('asks for the list at the address the app was built with', async () => {
  vi.stubEnv('VITE_API_URL', 'https://example.com/apple');
  server.use(
    http.get(
      'https://example.com/apple/us/rss/toppodcasts/limit=100/genre=1310/json',
      () => HttpResponse.json({ feed: { entry: [second] } }),
    ),
  );

  const podcasts = await fetchTopPodcasts(signal);

  expect(podcasts.map(({ title }) => title)).toEqual(['New Rory & MAL']);
});

test.for([
  ['id.attributes.im:id', { id: { attributes: { 'im:id': 'abc' } } }],
  ['im:name.label', { 'im:name': { label: '' } }],
  ['im:artist.label', { 'im:artist': {} }],
  ['im:image', { 'im:image': [] }],
  ['im:image.0.label', { 'im:image': [{ label: '' }] }],
] as const)(
  'a podcast with a wrong %s is discarded and logged, and the others are kept',
  async ([field, wrong]) => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    answerWith({ feed: { entry: [{ ...first, ...wrong }, second] } });

    const podcasts = await fetchTopPodcasts(signal);

    expect(podcasts.map(({ title }) => title)).toEqual(['New Rory & MAL']);
    expect(logged).toHaveBeenCalledOnce();
    const [error] = logged.mock.lastCall as [Error];
    expect(error.message).toContain(`at ${field}`);
  },
);

test.for([undefined, {}, { label: '' }])(
  'a podcast whose description is %o is kept without it',
  async (summary) => {
    answerWith({ feed: { entry: [{ ...first, summary }] } });

    const [podcast] = await fetchTopPodcasts(signal);

    expect(podcast).toMatchObject({ title: 'The Joe Budden Podcast' });
    expect(podcast).not.toHaveProperty('description');
    expect(cachedTopPodcasts()).toEqual([podcast]);
  },
);

test('takes the largest image, whatever their order', async () => {
  // Their URLs do not have the shape of those of Apple.
  vi.spyOn(console, 'warn').mockReturnValue();
  const image = (height: string) => ({
    label: `https://example.com/${height}.png`,
    attributes: { height },
  });
  const images = [image('60'), image('170'), image('55')];
  answerWith({ feed: { entry: [{ ...first, 'im:image': images }] } });

  const [podcast] = await fetchTopPodcasts(signal);

  expect(podcast?.imageUrl).toBe('https://example.com/170.png');
});

test('a response without the list is an error that says which field is wrong', async () => {
  answerWith({ feed: {} });

  await expect(fetchTopPodcasts(signal)).rejects.toThrow('at feed.entry');
});

test('a list without a single valid podcast is an error', async () => {
  const logged = vi.spyOn(console, 'error').mockReturnValue();
  answerWith({ feed: { entry: [{ ...first, 'im:name': {} }] } });

  await expect(fetchTopPodcasts(signal)).rejects.toThrow(
    'None of the podcasts of the list is valid',
  );
  expect(logged).toHaveBeenCalledOnce();
});

test('a response with an error status is an error that says which one', async () => {
  server.use(
    http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
  );

  await expect(fetchTopPodcasts(signal)).rejects.toThrow('503');
});

test('saves the podcasts for 24 hours, counted from the request and not from the response', async () => {
  vi.setSystemTime('2026-12-17T12:00:00Z');
  server.use(
    http.get(topPodcastsUrl, () => {
      vi.setSystemTime('2026-12-17T12:00:30Z');
    }),
  );
  const podcasts = await fetchTopPodcasts(signal);

  vi.setSystemTime('2026-12-18T11:59:59Z');
  expect(cachedTopPodcasts()).toEqual(podcasts);

  vi.setSystemTime('2026-12-18T12:00:00Z');
  expect(cachedTopPodcasts()).toBeUndefined();
});

test('saves the podcasts, not the response from Apple', async () => {
  const podcasts = await fetchTopPodcasts(signal);

  expect(savedList()).toHaveProperty('data', podcasts);
});

test('a saved list with a podcast that is not valid does not count', async () => {
  const [podcast] = await fetchTopPodcasts(signal);
  const damaged = { ...savedList(), data: [{ ...podcast, title: 42 }] };
  localStorage.setItem('podcaster:topPodcasts', JSON.stringify(damaged));

  expect(cachedTopPodcasts()).toBeUndefined();
});

function savedList() {
  const text = localStorage.getItem('podcaster:topPodcasts') ?? '{}';
  return JSON.parse(text) as object;
}

function answerWith(body: unknown) {
  server.use(
    http.get(topPodcastsUrl, () => HttpResponse.json(body as JsonBodyType)),
  );
}

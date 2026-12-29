import { http, HttpResponse } from 'msw';
import { expect, test, vi } from 'vitest';
import topPodcasts from '../../test/apple/topPodcasts.json' with { type: 'json' };
import { topPodcastsUrl } from '../../test/handlers';
import { server } from '../../test/server';
import {
  cachedTopPodcasts,
  fetchAndSaveTopPodcasts,
} from './cachedTopPodcasts';

const { signal } = new AbortController();

test('saves the podcasts for 24 hours, counted from the request and not from the response', async () => {
  vi.setSystemTime('2026-12-17T12:00:00Z');
  server.use(
    http.get(topPodcastsUrl, () => {
      vi.setSystemTime('2026-12-17T12:00:30Z');
    }),
  );
  const podcasts = await fetchAndSaveTopPodcasts(signal);

  vi.setSystemTime('2026-12-18T11:59:59Z');
  expect(cachedTopPodcasts()).toEqual(podcasts);

  vi.setSystemTime('2026-12-18T12:00:00Z');
  expect(cachedTopPodcasts()).toBeUndefined();
});

test('saves the podcasts, not the response from Apple', async () => {
  const podcasts = await fetchAndSaveTopPodcasts(signal);

  expect(savedList()).toHaveProperty('data', podcasts);
});

test('a podcast without a description is also saved', async () => {
  const [first] = topPodcasts.feed.entry;
  server.use(
    http.get(topPodcastsUrl, () =>
      HttpResponse.json({ feed: { entry: [{ ...first, summary: {} }] } }),
    ),
  );

  const podcasts = await fetchAndSaveTopPodcasts(signal);

  expect(podcasts).toHaveLength(1);
  expect(cachedTopPodcasts()).toEqual(podcasts);
});

test('a saved list with a podcast that is not valid does not count', async () => {
  const [podcast] = await fetchAndSaveTopPodcasts(signal);
  const damaged = { ...savedList(), data: [{ ...podcast, title: 42 }] };
  localStorage.setItem('podcaster:topPodcasts', JSON.stringify(damaged));

  expect(cachedTopPodcasts()).toBeUndefined();
});

function savedList() {
  const text = localStorage.getItem('podcaster:topPodcasts') ?? '{}';
  return JSON.parse(text) as object;
}

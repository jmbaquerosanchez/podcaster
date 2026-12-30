import { http } from 'msw';
import { expect, test, vi } from 'vitest';
import { podcastDetailRequest } from '../../test/handlers';
import { server } from '../../test/server';
import {
  cachedPodcastDetail,
  fetchAndSavePodcastDetail,
} from './cachedPodcastDetail';

const { signal } = new AbortController();

test('saves the detail for 24 hours, counted from the request and not from the response', async () => {
  vi.setSystemTime('2026-12-17T12:00:00Z');
  server.use(
    http.get(podcastDetailRequest('788236947'), () => {
      vi.setSystemTime('2026-12-17T12:00:30Z');
    }),
  );
  const detail = await fetchAndSavePodcastDetail('788236947', signal);

  vi.setSystemTime('2026-12-18T11:59:59Z');
  expect(cachedPodcastDetail('788236947')).toEqual(detail);

  vi.setSystemTime('2026-12-18T12:00:00Z');
  expect(cachedPodcastDetail('788236947')).toBeUndefined();
});

test('each podcast has its own entry', async () => {
  const songExploder = await fetchAndSavePodcastDetail('788236947', signal);
  expect(cachedPodcastDetail('1043486594')).toBeUndefined();

  const operaThatMoves = await fetchAndSavePodcastDetail('1043486594', signal);

  expect(cachedPodcastDetail('788236947')).toEqual(songExploder);
  expect(cachedPodcastDetail('1043486594')).toEqual(operaThatMoves);
});

test('a saved detail with an episode that is not valid does not count', async () => {
  const detail = await fetchAndSavePodcastDetail('788236947', signal);
  const key = 'podcaster:podcastDetail:788236947';
  const entry = JSON.parse(localStorage.getItem(key) ?? '{}') as object;
  const damaged = { ...detail, episodes: [{ title: 42 }] };

  localStorage.setItem(key, JSON.stringify({ ...entry, data: damaged }));

  expect(cachedPodcastDetail('788236947')).toBeUndefined();
});

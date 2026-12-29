import { delay, http } from 'msw';
import { expect, test } from 'vitest';
import { topPodcastsUrl } from '../test/handlers';
import { server } from '../test/server';
import { loadTopPodcasts } from './topPodcasts.server';

test('leaving before the response arrives cancels the request, without logging an error', async () => {
  const visit = new AbortController();
  let request: Request | undefined;
  server.use(
    http.get(topPodcastsUrl, async (info) => {
      request = info.request;
      visit.abort();
      await delay('infinite');
    }),
  );

  // If the rejection of the request was logged, the console guard would fail the test.
  expect(await loadTopPodcasts(visit.signal)).toBeUndefined();
  expect(request?.signal.aborted).toBe(true);
});

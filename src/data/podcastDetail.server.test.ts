import { http } from 'msw';
import { expect, test, vi } from 'vitest';
import { podcastDetailRequest, topPodcastsUrl } from '../test/handlers';
import { hold } from '../test/hold';
import { server } from '../test/server';
import { loadPodcastDetail } from './podcastDetail.server';

const { signal } = new AbortController();

test.for([
  ['the list', topPodcastsUrl, podcastDetailRequest('788236947')],
  ['the detail', podcastDetailRequest('788236947'), topPodcastsUrl],
] as const)(
  'does not wait for %s to ask Apple for the other one',
  async ([, slow, other]) => {
    const answer = hold(slow);
    const asked = vi.fn();
    server.use(http.get(other, asked));

    const loading = loadPodcastDetail('788236947', signal);

    await vi.waitFor(() => {
      expect(asked).toHaveBeenCalledOnce();
    });
    answer();
    expect(await loading).toMatchObject({
      status: 'success',
      data: { podcast: { description: expect.any(String) as string } },
    });
  },
);

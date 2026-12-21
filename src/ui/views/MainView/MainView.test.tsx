import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import topPodcasts from '../../../test/apple/topPodcasts.json' with { type: 'json' };
import { topPodcastsUrl } from '../../../test/handlers';
import { hold } from '../../../test/hold';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';

test('has a heading', () => {
  renderApp('/');

  expect(
    screen.getByRole('heading', { level: 1, name: 'Top music podcasts' }),
  ).toBeInTheDocument();
});

test('shows the 100 podcasts', async () => {
  renderApp('/');

  expect(await screen.findAllByRole('listitem')).toHaveLength(100);
});

test('while the podcasts load, shows a skeleton that screen readers ignore', async () => {
  const answer = hold(topPodcastsUrl);
  renderApp('/');

  expect(skeletonCards()).toHaveLength(100);

  answer();
  expect(await screen.findAllByRole('listitem')).toHaveLength(100);
  expect(skeletonCards()).toHaveLength(0);
});

test('each card shows the image, the title and the author, and the whole of it links to the podcast', async () => {
  renderApp('/');

  const link = await screen.findByRole('link', {
    name: 'Song Exploder Author: Hrishikesh Hirway',
  });

  expect(link).toHaveAttribute('href', '/podcast/788236947');
  expect(within(link).getByRole('presentation')).toHaveAttribute(
    'src',
    expect.stringMatching(/mzstatic\.com.*\/340x340bb\.webp$/),
  );
});

test('if Apple fails, shows a sentence and logs the message and the trace', async () => {
  const logged = vi.spyOn(console, 'error').mockReturnValue();
  server.use(
    http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
  );
  renderApp('/');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong. Please try again later.',
  );
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  expect(logged).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      message: expect.stringContaining('503') as string,
      stack: expect.stringContaining('topPodcasts.ts') as string,
    }),
  );
});

test('if Apple fails, the sentence takes the place of the skeleton', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  server.use(
    http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
  );
  const answer = hold(topPodcastsUrl);
  renderApp('/');
  expect(skeletonCards()).toHaveLength(100);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  answer();

  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(skeletonCards()).toHaveLength(0);
});

test('coming back shows the podcasts at once, without asking Apple again', async () => {
  renderApp('/');
  await leaveWhenLoaded();
  const request = vi.spyOn(globalThis, 'fetch');

  await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));

  expect(screen.getAllByRole('listitem')).toHaveLength(100);
  expect(skeletonCards()).toHaveLength(0);
  expect(request).not.toHaveBeenCalled();
});

describe('coming back after 24 hours', () => {
  test('asks Apple again and shows the new podcasts', async () => {
    vi.setSystemTime('2026-12-17T12:00:00Z');
    renderApp('/');
    await leaveWhenLoaded();

    vi.setSystemTime('2026-12-18T12:00:00Z');
    const [, second] = topPodcasts.feed.entry;
    server.use(
      http.get(topPodcastsUrl, () =>
        HttpResponse.json({ feed: { entry: [second] } }),
      ),
    );
    await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));

    expect(await screen.findAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('New Rory & MAL')).toBeInTheDocument();
  });

  test('if Apple fails, shows the error and not the old podcasts', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    vi.setSystemTime('2026-12-17T12:00:00Z');
    renderApp('/');
    await leaveWhenLoaded();

    vi.setSystemTime('2026-12-18T12:00:00Z');
    server.use(
      http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
    );
    await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });
});

test('if the browser does not allow saving, the podcasts are shown the same', async () => {
  // What Chrome does when the user blocks the data of the sites.
  vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Access is denied', 'SecurityError');
  });

  renderApp('/');

  expect(await screen.findAllByRole('listitem')).toHaveLength(100);
});

/** The cards that are on the screen but that a screen reader does not find. */
function skeletonCards() {
  const found = screen.queryAllByRole('listitem');
  return screen
    .queryAllByRole('listitem', { hidden: true })
    .filter((card) => !found.includes(card));
}

async function leaveWhenLoaded() {
  await userEvent.click(
    await screen.findByRole('link', { name: /^Song Exploder/ }),
  );
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
}

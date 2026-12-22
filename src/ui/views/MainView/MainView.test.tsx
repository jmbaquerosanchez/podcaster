import { fireEvent, screen, within } from '@testing-library/react';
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

test('while the podcasts load, shows the filter and a skeleton that screen readers ignore', async () => {
  const answer = hold(topPodcastsUrl);
  renderApp('/');

  expect(skeletonCards()).toHaveLength(100);
  expect(field()).toBeVisible();
  expect(counter()).toBeEmptyDOMElement();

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

describe('if the image of a card does not load', () => {
  test('shows the one Apple links to, and warns', async () => {
    const warned = vi.spyOn(console, 'warn').mockReturnValue();
    renderApp('/');
    const image = await songExploderImage();

    fireEvent.error(image);

    expect(image).toHaveAttribute(
      'src',
      expect.stringMatching(/mzstatic\.com.*\/170x170bb\.png$/),
    );
    expect(warned).toHaveBeenCalledExactlyOnceWith(
      'An image did not load, so the one Apple links to is shown',
      {
        podcastId: '788236947',
        url: expect.stringMatching(/\/340x340bb\.webp$/) as string,
      },
    );
  });

  test('and neither does that one, reports an error', async () => {
    vi.spyOn(console, 'warn').mockReturnValue();
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    renderApp('/');
    const image = await songExploderImage();

    fireEvent.error(image);
    fireEvent.error(image);

    expect(logged).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: 'The image of a podcast did not load',
      }),
      {
        podcastId: '788236947',
        url: expect.stringMatching(/\/170x170bb\.png$/) as string,
      },
    );
  });
});

test('a card leads to its podcast', async () => {
  renderApp('/');

  await userEvent.click(
    await screen.findByRole('link', { name: /^Song Exploder/ }),
  );

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Song Exploder' }),
  ).toBeInTheDocument();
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

describe('filtering', () => {
  test('the list and the counter change with each keystroke', async () => {
    renderApp('/');
    await screen.findAllByRole('listitem');
    expect(counter()).toHaveTextContent('100 podcasts');

    for (const [key, found] of [
      ['t', 85],
      ['i', 11],
      ['e', 2],
    ] as const) {
      await userEvent.type(field(), key);

      expect(screen.getAllByRole('listitem')).toHaveLength(found);
      expect(counter()).toHaveTextContent(`${String(found)} podcasts`);
    }

    await userEvent.type(field(), 'sto');

    expect(screen.getByRole('listitem')).toHaveTextContent('Tiësto');
    expect(counter()).toHaveTextContent(/^1 podcast$/);
  });

  test('when no podcast matches, the counter says 0 and a sentence explains it', async () => {
    renderApp('/');
    await screen.findAllByRole('listitem');

    await userEvent.type(field(), 'zzz');

    expect(counter()).toHaveTextContent(/^0 podcasts$/);
    expect(screen.getByText('No podcasts match your filter')).toBeVisible();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  test('the text is still there when coming back from another view', async () => {
    renderApp('/');
    await userEvent.type(field(), 'song expl');
    await leaveWhenLoaded();

    await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));

    expect(field()).toHaveValue('song expl');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  test('what is typed while the podcasts load is applied when they arrive', async () => {
    const answer = hold(topPodcastsUrl);
    renderApp('/');

    await userEvent.type(field(), 'tiesto');

    expect(counter()).toBeEmptyDOMElement();
    expect(
      screen.queryByText('No podcasts match your filter'),
    ).not.toBeInTheDocument();

    answer();
    expect(await screen.findAllByRole('listitem')).toHaveLength(1);
    expect(counter()).toHaveTextContent(/^1 podcast$/);
  });

  test('if Apple fails, the counter stays empty', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
    );
    renderApp('/');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(counter()).toBeEmptyDOMElement();
  });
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
  const warned = vi.spyOn(console, 'warn').mockReturnValue();
  // What Chrome does when the user blocks the data of the sites.
  vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Access is denied', 'SecurityError');
  });

  renderApp('/');

  expect(await screen.findAllByRole('listitem')).toHaveLength(100);
  expect(warned).toHaveBeenCalledOnce();
});

async function songExploderImage() {
  const card = await screen.findByRole('link', { name: /^Song Exploder/ });
  return within(card).getByRole('presentation');
}

function field() {
  return screen.getByRole('searchbox', { name: 'Filter podcasts' });
}

/** By its role, because that is what makes a screen reader announce its changes. */
function counter() {
  return within(screen.getByRole('main')).getByRole('status');
}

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

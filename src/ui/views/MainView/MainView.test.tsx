import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { topPodcastsUrl } from '../../../test/handlers';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';

test('has a heading', async () => {
  renderApp('/');

  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Top music podcasts',
    }),
  ).toBeInTheDocument();
});

test('shows the 100 podcasts', async () => {
  renderApp('/');

  expect(await screen.findAllByRole('listitem')).toHaveLength(100);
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

  test('the link of the header leads to the whole list', async () => {
    renderApp('/');
    await screen.findAllByRole('listitem');
    await userEvent.type(field(), 'song expl');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);

    await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));

    await waitFor(() => {
      expect(screen.getAllByRole('listitem')).toHaveLength(100);
    });
    expect(field()).toHaveValue('');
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

test('coming back when Apple fails shows the sentence, and not the podcasts of before', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  renderApp('/');
  await leaveWhenLoaded();
  server.use(
    http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
  );

  await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));

  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
});

function field() {
  return screen.getByRole('searchbox', { name: 'Filter podcasts' });
}

/** By its role, because that is what makes a screen reader announce its changes. */
function counter() {
  return within(screen.getByRole('main')).getByRole('status');
}

async function leaveWhenLoaded() {
  await userEvent.click(
    await screen.findByRole('link', { name: /^Song Exploder/ }),
  );
  await screen.findByRole('table');
}

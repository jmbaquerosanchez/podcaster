import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type JsonBodyType } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import songExploder from '../../../test/apple/songExploder.json' with { type: 'json' };
import { podcastDetailRequest, topPodcastsUrl } from '../../../test/handlers';
import { hold } from '../../../test/hold';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';

describe('sidebar', () => {
  test('shows the image, the title, the author and the description of the podcast', async () => {
    renderApp('/podcast/788236947');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Song Exploder' }),
    ).toBeVisible();
    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      expect.stringMatching(/mzstatic\.com.*\/340x340bb\.webp$/),
    );
    expect(screen.getByText('Hrishikesh Hirway')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Description:' })).toBeVisible();
    expect(
      screen.getByText(/^Song Exploder is a podcast where musicians/),
    ).toBeVisible();
  });

  test('the image, the title and the author link to the podcast', async () => {
    renderApp('/podcast/788236947');
    await screen.findByRole('heading', { level: 1 });

    for (const element of [
      screen.getByRole('presentation'),
      screen.getByText('Song Exploder'),
      screen.getByText('Hrishikesh Hirway'),
    ]) {
      expect(element.closest('a')).toHaveAttribute(
        'href',
        '/podcast/788236947',
      );
    }
  });
});

describe('episodes', () => {
  test('says how many there are in total, and that the table only has the latest', async () => {
    renderApp('/podcast/788236947');

    expect(
      await screen.findByRole('heading', { name: 'Episodes: 385' }),
    ).toBeVisible();
    expect(screen.getByText('Showing the latest 20')).toBeVisible();
    expect(episodeRows()).toHaveLength(20);
  });

  test('if the table has them all, it does not say that they are the latest', async () => {
    renderApp('/podcast/1043486594');

    expect(
      await screen.findByRole('heading', { name: 'Episodes: 3' }),
    ).toBeVisible();
    expect(episodeRows()).toHaveLength(3);
    expect(screen.queryByText(/^Showing the latest/)).not.toBeInTheDocument();
  });

  test('each one has its title, its date and its duration', async () => {
    vi.stubEnv('TZ', 'America/New_York');
    renderApp('/podcast/788236947');
    const table = within(await screen.findByRole('table'));

    expect(
      table.getAllByRole('columnheader').map(({ textContent }) => textContent),
    ).toEqual(['Title', 'Date', 'Duration']);
    expect(cells(episodeRows()[0])).toEqual([
      'Hans Zimmer - Dune',
      '16/12/2026',
      '29:24',
    ]);
  });

  test('one without a duration has a hyphen in its place', async () => {
    vi.stubEnv('TZ', 'America/New_York');
    renderApp('/podcast/1043486594');
    await screen.findByRole('table');

    expect(cells(episodeRows()[2])).toEqual([
      'Autumn 2015 season podcast',
      '24/9/2015',
      '-',
    ]);
  });

  test('the title of each one leads to it', async () => {
    renderApp('/podcast/788236947');
    const link = await screen.findByRole('link', {
      name: 'Hans Zimmer - Dune',
    });
    expect(link).toHaveAttribute(
      'href',
      '/podcast/788236947/episode/1000806471007',
    );

    await userEvent.click(link);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Hans Zimmer - Dune' }),
    ).toBeVisible();
  });

  test('one without audio is not in the table, which says how many there are', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    const [podcast, first, ...others] = songExploder.results;
    answerDetailWith([podcast, { ...first, episodeUrl: undefined }, ...others]);
    renderApp('/podcast/788236947');

    expect(await screen.findByText('Showing the latest 19')).toBeVisible();
    expect(episodeRows()).toHaveLength(19);
    expect(screen.queryByText('Hans Zimmer - Dune')).not.toBeInTheDocument();
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: expect.stringContaining('at episodeUrl') as string,
      }),
    );
  });

  test('if Apple does not give any, a sentence takes the place of the table', async () => {
    answerDetailWith(songExploder.results.slice(0, 1));
    renderApp('/podcast/788236947');

    expect(
      await screen.findByRole('heading', { name: 'Episodes: 385' }),
    ).toBeVisible();
    expect(screen.getByText('No episodes available')).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

describe('loading', () => {
  test.for([
    ['the list', 'the detail'],
    ['the detail', 'the list'],
  ] as const)(
    'both are requested at once, and when %s arrives nothing is shown until %s does',
    async ([first, last]) => {
      const answer = {
        'the list': hold(topPodcastsUrl),
        'the detail': hold(podcastDetailRequest('788236947')),
      };
      const request = vi.spyOn(globalThis, 'fetch');
      const saved = vi.spyOn(Storage.prototype, 'setItem');
      renderApp('/podcast/788236947');
      expect(request).toHaveBeenCalledTimes(2);

      answer[first]();
      // What arrives is saved before it reaches the view.
      await waitFor(() => {
        expect(saved).toHaveBeenCalledOnce();
      });
      expect(screen.getByRole('main')).toBeEmptyDOMElement();

      answer[last]();
      expect(
        await screen.findByRole('heading', { name: 'Description:' }),
      ).toBeVisible();
      expect(screen.getByRole('table')).toBeVisible();
    },
  );

  test('after having seen another podcast, only the detail is requested', async () => {
    renderApp('/podcast/1043486594');
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));
    await screen.findAllByRole('listitem');
    const request = vi.spyOn(globalThis, 'fetch');

    await userEvent.click(screen.getByRole('link', { name: /^Song Exploder/ }));

    expect(await screen.findByRole('table')).toBeVisible();
    expect(request).toHaveBeenCalledOnce();
  });

  test('coming back shows the podcast at once, without asking Apple again', async () => {
    renderApp('/podcast/788236947');
    await userEvent.click(
      await screen.findByRole('link', { name: 'Hans Zimmer - Dune' }),
    );
    await userEvent.click(screen.getByRole('link', { name: 'Podcaster' }));
    await screen.findAllByRole('listitem');
    const request = vi.spyOn(globalThis, 'fetch');

    await userEvent.click(screen.getByRole('link', { name: /^Song Exploder/ }));

    expect(screen.getByRole('table')).toBeVisible();
    expect(request).not.toHaveBeenCalled();
  });
});

describe('without a description', () => {
  test('a podcast that is not in the list is shown without that block', async () => {
    renderApp('/podcast/1043486594');

    expect(await screen.findByRole('table')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'podcast – Opera that moves' }),
    ).toBeVisible();
    expect(screen.queryByText('Description:')).not.toBeInTheDocument();
  });

  test('if the list fails, the podcast is shown without that block', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
    );
    renderApp('/podcast/788236947');

    expect(await screen.findByRole('table')).toBeVisible();
    expect(screen.queryByText('Description:')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(logged).toHaveBeenCalledOnce();
  });
});

describe('when there is no podcast to show', () => {
  test('if it does not exist, shows "Not found"', async () => {
    renderApp('/podcast/404');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not found' }),
    ).toBeVisible();
    await waitFor(() => {
      expect(document.title).toBe('Not found | Podcaster');
    });
  });

  test('if its identifier is not a number, shows "Not found" without asking Apple', () => {
    const request = vi.spyOn(globalThis, 'fetch');

    renderApp('/podcast/song-exploder');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Not found' }),
    ).toBeVisible();
    expect(request).not.toHaveBeenCalled();
  });

  test('if Apple fails, shows a sentence and logs the message and the trace', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    renderApp('/podcast/788236947');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again later.',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Podcast' }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Podcast | Podcaster');
    });
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: expect.stringContaining('503') as string,
        stack: expect.stringContaining('podcastDetail.ts') as string,
      }),
    );
  });
});

function episodeRows() {
  const [, ...rows] = screen.getAllByRole('row');
  return rows;
}

function cells(row: HTMLElement | undefined) {
  return [...(row?.children ?? [])].map(({ textContent }) => textContent);
}

function answerDetailWith(results: unknown[]) {
  server.use(
    http.get(podcastDetailRequest('788236947'), () =>
      HttpResponse.json({ results } as JsonBodyType),
    ),
  );
}

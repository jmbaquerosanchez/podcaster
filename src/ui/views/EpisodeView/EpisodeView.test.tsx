import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type JsonBodyType } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import songExploder from '../../../test/apple/songExploder.json' with { type: 'json' };
import { podcastDetailRequest, topPodcastsUrl } from '../../../test/handlers';
import { hold } from '../../../test/hold';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';

const duneUrl = '/podcast/788236947/episode/1000806471007';

describe('the episode', () => {
  test('shows its title, its description with its line breaks, and a native player', async () => {
    renderApp(duneUrl);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Hans Zimmer - Dune',
      }),
    ).toBeVisible();
    const description = screen.getByText(/^Dune Part 3 comes out/);
    expect(description.textContent).toBe(
      'Dune Part 3 comes out in theaters this month, and so I wanted to go back and revisit the episode that I made with composer Hans Zimmer. I interviewed him in 2021, when the first movie of the trilogy came out. He ended up winning an Oscar, a BAFTA, and a Golden Globe for his score.\nFor more info, visit songexploder.net/hans-zimmer.',
    );
    const player = screen.getByLabelText('Hans Zimmer - Dune');
    expect(player).toBeInstanceOf(HTMLAudioElement);
    expect(player).toHaveAttribute('controls');
    expect(player).toHaveAttribute(
      'src',
      'https://dts.podtrac.com/redirect.mp3/tracking.swap.fm/track/sblTq32fyWAjsHzze2LG/pscrb.fm/rss/p/dovetail.prxu.org/93/660ecfea-98da-461b-9a4f-4452ae9e6ca4/SongExploder222-Dune-Reissue-Part1.mp3',
    );
  });

  test('without a description, it is shown without that block', async () => {
    const [podcast, first, ...others] = songExploder.results;
    server.use(
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({
          results: [podcast, { ...first, description: undefined }, ...others],
        } as JsonBodyType),
      ),
    );
    renderApp(duneUrl);

    const heading = await screen.findByRole('heading', {
      level: 1,
      name: 'Hans Zimmer - Dune',
    });
    const episode = within(heading.closest('section') ?? document.body);
    expect(episode.queryByRole('paragraph')).not.toBeInTheDocument();
    expect(episode.getByLabelText('Hans Zimmer - Dune')).toBeVisible();
  });
});

describe('loading', () => {
  test('coming from the podcast, it is shown at once without asking Apple again, with the focus on its title', async () => {
    renderApp('/podcast/788236947');
    const link = await screen.findByRole('link', {
      name: 'Hans Zimmer - Dune',
    });
    const request = vi.spyOn(globalThis, 'fetch');

    await userEvent.click(link);

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'Hans Zimmer - Dune',
    });
    await waitFor(() => {
      expect(heading).toHaveFocus();
    });
    expect(request).not.toHaveBeenCalled();
  });

  test('opened by its URL, nothing is shown until both the detail and the list arrive', async () => {
    const answer = {
      list: hold(topPodcastsUrl),
      detail: hold(podcastDetailRequest('788236947')),
    };
    const saved = vi.spyOn(Storage.prototype, 'setItem');
    renderApp(duneUrl);

    answer.detail();
    // What arrives is saved before it reaches the view.
    await waitFor(() => {
      expect(saved).toHaveBeenCalledOnce();
    });
    expect(screen.getByRole('main')).toBeEmptyDOMElement();

    answer.list();
    expect(
      await screen.findByRole('heading', { name: 'Hans Zimmer - Dune' }),
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Description:' })).toBeVisible();
  });
});

describe('when there is no episode to show', () => {
  test('if it is not among the ones of the detail, shows "Not found"', async () => {
    renderApp('/podcast/788236947/episode/1000000000000');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not found' }),
    ).toBeVisible();
    await waitFor(() => {
      expect(document.title).toBe('Not found | Podcaster');
    });
  });

  test('if it is not among the ones of the detail, says so without waiting for the list', async () => {
    hold(topPodcastsUrl);

    renderApp('/podcast/788236947/episode/1000000000000');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not found' }),
    ).toBeVisible();
  });

  test('if its podcast does not exist, shows "Not found"', async () => {
    renderApp('/podcast/404/episode/1000806471007');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not found' }),
    ).toBeVisible();
  });

  test('if Apple fails, shows a sentence and logs the message and the trace', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    renderApp(duneUrl);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again later.',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Episode' }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Episode | Podcaster');
    });
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: expect.stringContaining('503') as string,
        stack: expect.stringContaining('podcastDetail.ts') as string,
      }),
    );
  });
});

describe('sidebar', () => {
  test('shows the image, the title, the author and the description of the podcast', async () => {
    renderApp(duneUrl);
    await screen.findByRole('heading', { name: 'Hans Zimmer - Dune' });

    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      expect.stringMatching(/mzstatic\.com.*\/340x340bb\.webp$/),
    );
    expect(screen.getByText('Song Exploder')).toBeVisible();
    expect(screen.getByText('Hrishikesh Hirway')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Description:' })).toBeVisible();
    expect(
      screen.getByText(/^Song Exploder is a podcast where musicians/),
    ).toBeVisible();
  });

  test('the heading of the view, and the title of the page, are the ones of the episode, not of the podcast', async () => {
    renderApp(duneUrl);

    expect(
      await screen.findByRole('heading', { level: 1 }),
    ).toHaveAccessibleName('Hans Zimmer - Dune');
    expect(
      screen.queryByRole('heading', { name: 'Song Exploder' }),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Hans Zimmer - Dune | Podcaster');
    });
  });

  test('the image, the title and the author lead to the podcast', async () => {
    renderApp(duneUrl);
    await screen.findByRole('heading', { name: 'Hans Zimmer - Dune' });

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
    await userEvent.click(screen.getByText('Song Exploder'));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Song Exploder' }),
    ).toHaveFocus();
    expect(screen.getByRole('table')).toBeVisible();
  });
});

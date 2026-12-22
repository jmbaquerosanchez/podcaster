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
    describeDune(undefined);
    renderApp(duneUrl);

    const episode = await findEpisode('Hans Zimmer - Dune');
    expect(episode.queryByRole('paragraph')).not.toBeInTheDocument();
    expect(episode.getByLabelText('Hans Zimmer - Dune')).toBeVisible();
  });
});

describe('the description', () => {
  test('in HTML, shows its links, bold, italics, paragraphs and lists', async () => {
    renderApp('/podcast/788236947/episode/1000805166323');
    const episode = await findEpisode('Madison Cunningham - My Full Name');

    expect(
      episode.getByRole('link', {
        name: 'songexploder.net/madison-cunningham',
      }),
    ).toHaveAttribute('href', 'https://songexploder.net/madison-cunningham');
    expect(episode.getByRole('strong')).toHaveTextContent('Madison Cunningham');
    expect(episode.getByRole('emphasis')).toHaveTextContent('Ace');
    expect(episode.getAllByRole('paragraph')).toHaveLength(2);
    expect(
      within(episode.getByRole('list'))
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['Andrew Bird', 'Lucy Dacus', 'Mumford & Sons']);
  });

  test('removes the scripts, the event handlers and the links that run code', async () => {
    describeDune(
      '<p onclick="alert(1)">Hello<script>alert(2)</script></p>' +
        '<img src="https://example.com/cover.png" alt="Cover" onerror="alert(3)">' +
        '<a href="javascript:alert(4)">Run</a>',
    );
    renderApp(duneUrl);
    const episode = await findEpisode('Hans Zimmer - Dune');

    expect(document.scripts).toHaveLength(0);
    expect(episode.getByText('Hello')).not.toHaveAttribute('onclick');
    expect(episode.getByRole('img', { name: 'Cover' })).not.toHaveAttribute(
      'onerror',
    );
    expect(episode.getByText('Run')).not.toHaveAttribute('href');
  });

  test('removes the inline styles, and marks as decorative the images without an alternative text', async () => {
    describeDune(
      '<p style="color: #fff">Pale</p>' +
        '<img src="https://example.com/border.png">' +
        '<img src="https://example.com/cover.png" alt="Cover">',
    );
    renderApp(duneUrl);
    const episode = await findEpisode('Hans Zimmer - Dune');

    expect(episode.getByText('Pale')).not.toHaveAttribute('style');
    expect(episode.getByRole('presentation')).toHaveAttribute(
      'src',
      'https://example.com/border.png',
    );
    expect(episode.getByRole('img', { name: 'Cover' })).toBeInTheDocument();
  });

  test('opens its links in another tab, which has no access to ours', async () => {
    describeDune(
      '<a href="https://example.com" target="_self" rel="opener">Example</a>',
    );
    renderApp(duneUrl);
    const episode = await findEpisode('Hans Zimmer - Dune');

    const link = episode.getByRole('link', { name: 'Example' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener');
  });

  test('in plain text, keeps its line breaks, and its loose URLs are not turned into links', async () => {
    describeDune('Donate here:\nhttps://example.com/donate');
    renderApp(duneUrl);
    const episode = await findEpisode('Hans Zimmer - Dune');

    expect(episode.getByText(/^Donate here/).textContent).toBe(
      'Donate here:\nhttps://example.com/donate',
    );
    expect(episode.queryByRole('link')).not.toBeInTheDocument();
  });

  test('in HTML badly closed, does not break the rest of the view', async () => {
    describeDune('<ul><li><b>Bold</div></section><li>Second</ul>');
    renderApp(duneUrl);
    const episode = await findEpisode('Hans Zimmer - Dune');

    expect(episode.getAllByRole('listitem')).toHaveLength(2);
    const player = episode.getByLabelText('Hans Zimmer - Dune');
    expect(player.closest('b')).toBeNull();
  });

  test('keeps only the tags of a text, so that those of a third party do not change the structure of the view', async () => {
    describeDune(
      '<h1>Credits</h1>' +
        '<form><input aria-label="Email"><button>Subscribe</button></form>' +
        '<style>main { display: none }</style>',
    );
    renderApp(duneUrl);
    const episode = await findEpisode('Hans Zimmer - Dune');

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(episode.getByText(/Credits/)).toBeVisible();
    expect(episode.queryByRole('textbox')).not.toBeInTheDocument();
    expect(episode.queryByRole('button')).not.toBeInTheDocument();
    expect(episode.queryByText(/display: none/)).not.toBeInTheDocument();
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

/** Gives that description to Dune, the first episode of Song Exploder. */
function describeDune(description: string | undefined) {
  const [podcast, first, ...others] = songExploder.results;
  server.use(
    http.get(podcastDetailRequest('788236947'), () =>
      HttpResponse.json({
        results: [podcast, { ...first, description }, ...others],
      } as JsonBodyType),
    ),
  );
}

/** Waits for the episode with that title, and looks only inside its section. */
async function findEpisode(title: string) {
  const heading = await screen.findByRole('heading', { level: 1, name: title });
  const section = heading.closest('section');
  if (!section) throw new Error(`The episode "${title}" has no section`);
  return within(section);
}

import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { podcastDetailRequest, topPodcastsUrl } from '../test/handlers';
import { hold } from '../test/hold';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

describe('header', () => {
  test('its title links to the main view', async () => {
    renderApp('/does/not/exist');

    const header = within(screen.getByRole('banner'));
    await userEvent.click(header.getByRole('link', { name: 'Podcaster' }));

    expect(
      await screen.findByRole('heading', { name: 'Top music podcasts' }),
    ).toBeInTheDocument();
  });
});

describe('changing view', () => {
  test('changes the page title', async () => {
    renderApp('/does/not/exist');
    await waitFor(() => {
      expect(document.title).toBe('Not found | Podcaster');
    });

    await userEvent.click(homeLink());

    await waitFor(() => {
      expect(document.title).toBe('Top music podcasts | Podcaster');
    });
  });

  test('moves the focus to the heading of the new view', async () => {
    renderApp('/does/not/exist');
    await screen.findByRole('heading', { name: 'Not found' });

    await userEvent.click(homeLink());

    expect(
      await screen.findByRole('heading', { name: 'Top music podcasts' }),
    ).toHaveFocus();
  });

  test('when the new view has to load, the page title and the focus change once it has its data', async () => {
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('link', { name: /^Song Exploder/ }),
    );

    const heading = await screen.findByRole('heading', {
      name: 'Song Exploder',
    });
    await waitFor(() => {
      expect(heading).toHaveFocus();
    });
    expect(document.title).toBe('Song Exploder | Podcaster');
  });

  test('when the new view fails to load, the focus also moves to its heading', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('link', { name: /^Song Exploder/ }),
    );

    const heading = await screen.findByRole('heading', { name: 'Podcast' });
    await waitFor(() => {
      expect(heading).toHaveFocus();
    });
  });

  test('opening the app does not move the focus', async () => {
    renderApp('/');
    await screen.findAllByRole('listitem');

    expect(document.body).toHaveFocus();
  });

  test('a link to the view that is already open does not move the focus', async () => {
    renderApp('/podcast/788236947');
    await screen.findByRole('table');
    const author = screen.getByRole('link', { name: 'Hrishikesh Hirway' });

    await userEvent.click(author);

    expect(author).toHaveFocus();
  });

  test('opening the app in a view that has to load does not move the focus either', async () => {
    renderApp('/podcast/788236947');

    // The heading gives the page its title when it could also have taken the focus.
    await waitFor(() => {
      expect(document.title).toBe('Song Exploder | Podcaster');
    });
    expect(document.body).toHaveFocus();
  });
});

describe('navigation indicator', () => {
  test('it is shown when the wait gets to 200 ms, and goes away as soon as the new view arrives', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Song Exploder/ });
    const answer = hold(podcastDetailRequest('788236947'));
    holdTheClock();

    fireEvent.click(card);

    pass(199);
    expect(indicator()).not.toBeInTheDocument();
    pass(1);
    expect(indicator()).toBeInTheDocument();

    answer();
    await untilShown('heading', 'Song Exploder');
    expect(indicator()).not.toBeInTheDocument();
  });

  test('a shorter wait does not show it, not even later', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Song Exploder/ });
    const answer = hold(podcastDetailRequest('788236947'));
    holdTheClock();

    fireEvent.click(card);
    pass(199);
    answer();
    await untilShown('heading', 'Song Exploder');

    pass(10_000);
    expect(indicator()).not.toBeInTheDocument();
  });

  test('when the new view fails to load, it goes away', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('link', { name: /^Song Exploder/ }),
    );

    expect(await screen.findByRole('alert')).toBeVisible();
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });

  test('after leaving a view that was still loading, it only waits for the last one', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Song Exploder/ });
    hold(podcastDetailRequest('788236947'));
    const answer = hold(topPodcastsUrl);
    await userEvent.click(card);
    expect(await findIndicator()).toBeVisible();

    await userEvent.click(homeLink());

    expect(indicator()).toBeInTheDocument();
    answer();
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
    expect(screen.getAllByRole('listitem')).toHaveLength(100);
  });

  test('while the server prepares the new view, the previous one stays', async () => {
    renderApp('/does/not/exist');
    await screen.findByRole('heading', { name: 'Not found' });
    const answer = hold(topPodcastsUrl);

    await userEvent.click(homeLink());

    expect(await findIndicator()).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Not found' })).toBeVisible();

    answer();
    expect(await screen.findAllByRole('listitem')).toHaveLength(100);
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });

  test('opening the app does not show it', async () => {
    renderApp('/podcast/788236947');
    await screen.findByRole('table');

    expect(indicator()).not.toBeInTheDocument();
  });
});

describe('announcing the load to screen readers', () => {
  test('it is announced when the indicator is shown', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Song Exploder/ });
    await waitFor(() => {
      expect(announcement()).toBeEmptyDOMElement();
    });
    const answer = hold(podcastDetailRequest('788236947'));

    await userEvent.click(card);

    expect(await findIndicator()).toBeVisible();
    expect(announcement()).toHaveTextContent(/^Loading$/);

    answer();
    expect(await screen.findByRole('table')).toBeVisible();
    await waitFor(() => {
      expect(announcement()).toBeEmptyDOMElement();
    });
  });
});

function homeLink() {
  return screen.getByRole('link', { name: 'Podcaster' });
}

function indicator() {
  return screen.queryByRole('progressbar', { name: 'Loading' });
}

function findIndicator() {
  return screen.findByRole('progressbar', { name: 'Loading' });
}

/** By its role, because that is what makes a screen reader announce its changes. */
function announcement() {
  return within(screen.getByRole('banner')).getByRole('status');
}

/**
 * Waits for a heading or a link while the clock is held, when `findByRole` cannot. Each `act` lets
 * the pending requests go on, without any time passing for the app.
 */
async function untilShown(role: string, name: string) {
  for (let turns = 0; turns < 1000; turns += 1) {
    if (screen.queryByRole(role, { name })) return;
    await act(() => Promise.resolve());
  }
  throw new Error(`The ${role} "${name}" does not appear`);
}

/** From here on, time only passes with `pass()`. */
function holdTheClock() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
}

function pass(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

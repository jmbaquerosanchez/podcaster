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
    expect(document.title).toBe('Not found | Podcaster');

    await userEvent.click(homeLink());

    await waitFor(() => {
      expect(document.title).toBe('Top music podcasts | Podcaster');
    });
  });

  test('moves the focus to the heading of the new view', async () => {
    renderApp('/does/not/exist');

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
  test('with the data in the cache it is shown for 300 ms, and the content does not wait for it', async () => {
    const card = await returnToTheListFromSongExploder();
    holdTheClock();

    await clickAtOnce(card);

    expect(screen.getByRole('table')).toBeVisible();
    expect(indicator()).toBeInTheDocument();
    pass(299);
    expect(indicator()).toBeInTheDocument();
    pass(1);
    expect(indicator()).not.toBeInTheDocument();
  });

  test('with several navigations in a row it is shown until 300 ms after the last one', async () => {
    const card = await returnToTheListFromSongExploder();
    holdTheClock();

    await clickAtOnce(card);
    pass(200);
    await clickAtOnce(screen.getByRole('link', { name: 'Hans Zimmer - Dune' }));

    pass(299);
    expect(indicator()).toBeInTheDocument();
    pass(1);
    expect(indicator()).not.toBeInTheDocument();
  });

  test('when the new view has to load, it is shown until it has its data', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Song Exploder/ });
    const answer = hold(podcastDetailRequest('788236947'));
    holdTheClock();

    fireEvent.click(card);

    pass(10_000);
    expect(indicator()).toBeInTheDocument();

    vi.useRealTimers();
    answer();
    expect(await screen.findByRole('table')).toBeVisible();
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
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
    holdTheClock();
    fireEvent.click(card);
    pass(1000);
    vi.useRealTimers();

    await userEvent.click(homeLink());

    expect(indicator()).toBeInTheDocument();
    expect(await screen.findAllByRole('listitem')).toHaveLength(100);
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });

  test('when the server has to give the new view, the previous one stays until it does', async () => {
    renderApp('/does/not/exist');
    const answer = hold(topPodcastsUrl);

    await userEvent.click(homeLink());

    expect(screen.getByRole('heading', { name: 'Not found' })).toBeVisible();
    expect(indicator()).toBeInTheDocument();

    answer();
    expect(await screen.findAllByRole('listitem')).toHaveLength(100);
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });

  test('a link to the view that is already open shows it, but does not move the focus', async () => {
    await openSongExploderFromTheList();
    const author = screen.getByRole('link', { name: 'Hrishikesh Hirway' });

    await userEvent.click(author);

    expect(indicator()).toBeInTheDocument();
    expect(author).toHaveFocus();
  });

  test('opening the app in a view without data does not show it', () => {
    renderApp('/does/not/exist');

    expect(indicator()).not.toBeInTheDocument();
  });

  test('opening the app in a view that asks Apple for its data shows it until they arrive', async () => {
    const answer = hold(topPodcastsUrl);
    renderApp('/podcast/788236947');

    expect(indicator()).toBeInTheDocument();

    answer();
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });
});

describe('announcing the load to screen readers', () => {
  test('it is announced while the new view waits for Apple', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Song Exploder/ });
    await waitFor(() => {
      expect(announcement()).toBeEmptyDOMElement();
    });
    const answer = hold(podcastDetailRequest('788236947'));

    await userEvent.click(card);

    expect(announcement()).toHaveTextContent(/^Loading$/);

    answer();
    expect(await screen.findByRole('table')).toBeVisible();
    await waitFor(() => {
      expect(announcement()).toBeEmptyDOMElement();
    });
  });

  test('it is also announced while the new view waits for the server', async () => {
    renderApp('/does/not/exist');
    const answer = hold(topPodcastsUrl);

    await userEvent.click(homeLink());

    expect(announcement()).toHaveTextContent(/^Loading$/);

    answer();
    expect(await screen.findAllByRole('listitem')).toHaveLength(100);
    expect(announcement()).toBeEmptyDOMElement();
  });

  test('with the data in the cache there is nothing to announce', async () => {
    const card = await returnToTheListFromSongExploder();

    await clickAtOnce(card);

    expect(indicator()).toBeInTheDocument();
    expect(announcement()).toBeEmptyDOMElement();
  });
});

function homeLink() {
  return screen.getByRole('link', { name: 'Podcaster' });
}

function indicator() {
  return within(screen.getByRole('banner')).queryByRole('progressbar', {
    name: 'Loading',
  });
}

/** By its role, because that is what makes a screen reader announce its changes. */
function announcement() {
  return within(screen.getByRole('banner')).getByRole('status');
}

/** Leaves the podcast in the cache, and the app without any navigation under way. */
async function openSongExploderFromTheList() {
  renderApp('/');
  await userEvent.click(
    await screen.findByRole('link', { name: /^Song Exploder/ }),
  );
  await screen.findByRole('table');
  await waitFor(() => {
    expect(indicator()).not.toBeInTheDocument();
  });
}

/** The same, but back in the list. Returns the card that opens the podcast again. */
async function returnToTheListFromSongExploder() {
  await openSongExploderFromTheList();
  await userEvent.click(homeLink());
  // Until the list arrives, the podcast is still there, with a link of the same name.
  await screen.findAllByRole('listitem');
  const card = screen.getByRole('link', { name: /^Song Exploder/ });
  await waitFor(() => {
    expect(indicator()).not.toBeInTheDocument();
  });
  return card;
}

/** Clicks and lets the router change the view, without waiting for any time to pass. */
async function clickAtOnce(element: HTMLElement) {
  await act(() => {
    fireEvent.click(element);
    return Promise.resolve();
  });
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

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
import { topPodcastsUrl } from '../test/handlers';
import { hold } from '../test/hold';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

describe('header', () => {
  test('its title links to the main view', async () => {
    renderApp('/does/not/exist');

    const header = within(screen.getByRole('banner'));
    await userEvent.click(header.getByRole('link', { name: 'Podcaster' }));

    expect(
      screen.getByRole('heading', { name: 'Top music podcasts' }),
    ).toBeInTheDocument();
  });
});

describe('changing view', () => {
  test('changes the page title', async () => {
    renderApp('/does/not/exist');
    expect(document.title).toBe('Not found | Podcaster');

    await userEvent.click(homeLink());

    expect(document.title).toBe('Top music podcasts | Podcaster');
  });

  test('moves the focus to the heading of the new view', async () => {
    renderApp('/does/not/exist');

    await userEvent.click(homeLink());

    expect(
      screen.getByRole('heading', { name: 'Top music podcasts' }),
    ).toHaveFocus();
  });

  test('opening the app does not move the focus', () => {
    renderApp('/');

    expect(document.body).toHaveFocus();
  });
});

describe('navigation indicator', () => {
  test('with the data in the cache it is shown for 300 ms, and the content does not wait for it', async () => {
    await leaveTheList();
    holdTheClock();

    fireEvent.click(homeLink());

    expect(screen.getAllByRole('listitem')).toHaveLength(100);
    expect(indicator()).toBeInTheDocument();
    pass(299);
    expect(indicator()).toBeInTheDocument();
    pass(1);
    expect(indicator()).not.toBeInTheDocument();
  });

  test('with several navigations in a row it is shown until 300 ms after the last one', async () => {
    await leaveTheList();
    holdTheClock();

    fireEvent.click(homeLink());
    pass(200);
    fireEvent.click(screen.getByRole('link', { name: /^Song Exploder/ }));

    pass(299);
    expect(indicator()).toBeInTheDocument();
    pass(1);
    expect(indicator()).not.toBeInTheDocument();
  });

  test('when the new view has to load, it is shown until it has its data', async () => {
    const answer = hold(topPodcastsUrl);
    renderApp('/does/not/exist');
    holdTheClock();

    fireEvent.click(homeLink());

    pass(10_000);
    expect(indicator()).toBeInTheDocument();

    vi.useRealTimers();
    answer();
    expect(await screen.findAllByRole('listitem')).toHaveLength(100);
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });

  test('when the new view fails to load, it goes away', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
    );
    renderApp('/does/not/exist');

    await userEvent.click(homeLink());

    expect(await screen.findByRole('alert')).toBeVisible();
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });

  test('a link to the view that is already open shows it, but does not move the focus', async () => {
    renderApp('/');
    await screen.findAllByRole('listitem');
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });

    await userEvent.click(homeLink());

    expect(indicator()).toBeInTheDocument();
    expect(homeLink()).toHaveFocus();
  });

  test('opening the app in a view without data does not show it', () => {
    renderApp('/does/not/exist');

    expect(indicator()).not.toBeInTheDocument();
  });

  test('opening the app in a view that has to load shows it until its data arrive', async () => {
    const answer = hold(topPodcastsUrl);
    renderApp('/');

    expect(indicator()).toBeInTheDocument();

    answer();
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });
});

describe('announcing the load to screen readers', () => {
  test('it is announced while the new view waits for Apple', async () => {
    const answer = hold(topPodcastsUrl);
    renderApp('/does/not/exist');
    expect(announcement()).toBeEmptyDOMElement();

    await userEvent.click(homeLink());

    expect(announcement()).toHaveTextContent(/^Loading$/);

    answer();
    expect(await screen.findAllByRole('listitem')).toHaveLength(100);
    await waitFor(() => {
      expect(announcement()).toBeEmptyDOMElement();
    });
  });

  test('with the data in the cache there is nothing to announce', async () => {
    await leaveTheList();

    fireEvent.click(homeLink());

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

/** Leaves the list in the cache, another view open and no navigation under way. */
async function leaveTheList() {
  renderApp('/');
  await userEvent.click(
    await screen.findByRole('link', { name: /^Song Exploder/ }),
  );
  await waitFor(() => {
    expect(indicator()).not.toBeInTheDocument();
  });
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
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

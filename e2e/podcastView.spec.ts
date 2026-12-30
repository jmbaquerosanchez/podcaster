import type { Locator } from '@playwright/test';
import { http, HttpResponse } from 'msw';
import songExploder from '../src/test/apple/songExploder.json' with { type: 'json' };
import topPodcasts from '../src/test/apple/topPodcasts.json' with { type: 'json' };
import { podcastDetailRequest, topPodcastsUrl } from '../src/test/handlers';
import { expect, test } from './fixtures';

test('the sidebar is next to the episodes on desktop and above them on a mobile', async ({
  page,
}) => {
  await page.goto('/podcast/788236947');
  const sidebar = await box(page.getByText('Description:'));
  const episodes = await box(page.getByRole('table'));

  const { width } = page.viewportSize() ?? { width: 0 };
  if (width < 720) {
    expect(sidebar.y).toBeLessThan(episodes.y);
    expect(sidebar.x).toBeLessThan(episodes.x + episodes.width);
  } else {
    expect(sidebar.x + sidebar.width).toBeLessThan(episodes.x);
  }
});

test('the table shows its three columns, also on a mobile', async ({
  page,
}) => {
  await page.goto('/podcast/788236947');
  const { width = 0 } = page.viewportSize() ?? {};

  for (const name of ['Title', 'Date', 'Duration']) {
    const header = page.getByRole('columnheader', { name });
    await expect(header).toBeVisible();
    const { x, width: ownWidth } = await box(header);
    expect(x + ownWidth).toBeLessThanOrEqual(width);
  }
});

test('the keyboard reaches each episode, shows the focus and opens it without reloading the document', async ({
  page,
}) => {
  await page.goto('/podcast/1043486594');
  const episode = page.getByRole('link', { name: /^ETO Podcast, Episode 2/ });
  await expect(episode).toBeVisible();
  let reloads = 0;
  page.on('domcontentloaded', () => (reloads += 1));

  // The title of the app, the podcast and its author go first.
  for (let presses = 0; presses < 4; presses += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(episode).toBeFocused();
  await expect(episode).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/podcast/1043486594/episode/1000375866321');
  expect(reloads).toBe(0);
});

test('jumping in the history from one podcast to another shows the other one', async ({
  page,
}) => {
  await page.goto('/podcast/1043486594');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('podcast – Opera that moves');
  await page.getByRole('link', { name: 'Podcaster' }).click();
  await page.getByRole('link', { name: /^Song Exploder/ }).click();
  await expect(heading).toHaveText('Song Exploder');

  // Over the main view, so the view of a podcast does not close in between.
  await page.evaluate(() => {
    history.go(-2);
  });

  await expect(heading).toHaveText('podcast – Opera that moves');
  // The link that was opened from there.
  await expect(page.getByRole('link', { name: 'Podcaster' })).toBeFocused();
  await expect(page.getByRole('table')).toContainText(
    'Autumn 2015 season podcast',
  );
});

test('between a podcast and its episodes nothing is asked for', async ({
  page,
}) => {
  const episodeView = page.waitForResponse(/\/assets\/episode-/);
  await page.goto('/podcast/788236947');
  await (await episodeView).finished();
  const heading = page.getByRole('heading', { level: 1 });
  const asked: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (/\.(data|js)$/.test(pathname)) asked.push(pathname);
  });

  await page.getByRole('link', { name: 'Hans Zimmer - Dune' }).click();
  await expect(heading).toHaveText('Hans Zimmer - Dune');
  await page.getByRole('link', { name: 'Hrishikesh Hirway' }).click();
  await expect(heading).toHaveText('Song Exploder');
  await page.goBack();
  await expect(heading).toHaveText('Hans Zimmer - Dune');

  expect(asked).toEqual([]);
});

test.describe('after an error', () => {
  // Chrome writes the page with a 500 to the console, and the server its error.
  test.use({ cleanConsole: false });

  test('going back from an episode asks for its podcast again', async ({
    page,
    network,
  }) => {
    let fails = false;
    network.use(
      http.get(podcastDetailRequest('788236947'), () =>
        fails ? HttpResponse.json({}, { status: 503 }) : undefined,
      ),
    );
    await page.goto('/podcast/788236947');
    await page.getByRole('link', { name: 'Hans Zimmer - Dune' }).click();
    await expect(page).toHaveURL(/\/episode\//);
    fails = true;
    await page.reload();
    await expect(page.getByRole('alert')).toBeVisible();
    fails = false;

    await page.goBack();

    await expect(page.getByRole('table')).toBeVisible();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the podcast can be read whole, and each episode has its link', async ({
    page,
  }) => {
    const [, ...episodes] = songExploder.results;
    await page.goto('/podcast/788236947');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Song Exploder',
    );
    await expect(
      page.getByRole('link', { name: 'Hrishikesh Hirway', exact: true }),
    ).toBeVisible();
    const description = page.getByText(/^Song Exploder is a podcast/);
    await expect(description).toBeVisible();
    // Nothing would happen on pressing the button that shows the rest.
    expect(await isCut(description)).toBe(false);
    await expect(page.getByRole('button')).toHaveCount(0);
    const links = await page
      .getByRole('row')
      .getByRole('link')
      .evaluateAll((all) =>
        all.map((link) => [link.textContent, link.getAttribute('href')]),
      );
    expect(links).toEqual(
      episodes.map(({ trackName, trackId }) => [
        trackName,
        `/podcast/788236947/episode/${String(trackId)}`,
      ]),
    );
  });
});

test.describe('opening it from the list without a connection', () => {
  // Chrome writes the failed request to the console.
  test.use({ cleanConsole: false });

  test('shows the sentence, and the app is still usable', async ({
    page,
    context,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await context.setOffline(true);

    await page.getByRole('link', { name: /^Song Exploder/ }).click();

    await expect(page.getByRole('alert')).toHaveText(
      'Something went wrong. Please try again later.',
    );
    await expect(page.getByRole('heading', { name: 'Podcast' })).toBeFocused();
    await expect(page.getByRole('link', { name: 'Podcaster' })).toBeVisible();
  });
});

test.describe('the description', () => {
  test('on a mobile, a long one is cut, and «Show more» below it shows it whole', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'On desktop it is always whole');
    await page.goto('/podcast/788236947');
    const description = page.getByText(/^Song Exploder is a podcast/);
    const showMore = page.getByRole('button', { name: 'Show more' });

    expect(await isCut(description)).toBe(true);
    const { y, height } = await box(description);
    expect((await box(showMore)).y).toBeGreaterThanOrEqual(y + height);

    await showMore.click();

    expect(await isCut(description)).toBe(false);
    expect((await box(description)).height).toBeGreaterThan(height);
  });

  test('on desktop, even the longest one in the list is whole and without a button', async ({
    page,
    isMobile,
    network,
  }) => {
    test.skip(isMobile, 'On a mobile a long one is cut');
    const [longest = ''] = topPodcasts.feed.entry
      .map(({ summary }) => summary.label)
      .sort((one, other) => other.length - one.length);
    network.use(listWithDescription(longest));
    await page.goto('/podcast/788236947');
    const description = page.getByText(longest.slice(0, 50));

    await expect(description).toBeVisible();
    expect(await isCut(description)).toBe(false);
    await expect(page.getByRole('button')).toHaveCount(0);
  });

  test('a short one is whole and without a button', async ({
    page,
    network,
  }) => {
    network.use(listWithDescription('Musicians take apart their songs.'));
    await page.goto('/podcast/788236947');
    const description = page.getByText('Musicians take apart their songs.');

    await expect(description).toBeVisible();
    expect(await isCut(description)).toBe(false);
    await expect(page.getByRole('button')).toHaveCount(0);
  });

  test('on a mobile, the keyboard expands it and cuts it again, and the button says whether it is expanded', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'On desktop there is no button');
    await page.goto('/podcast/788236947');
    const description = page.getByText(/^Song Exploder is a podcast/);
    await expect(description).toBeVisible();
    const collapsed = page.getByRole('button', {
      name: 'Show more',
      expanded: false,
    });
    const expanded = page.getByRole('button', {
      name: 'Show less',
      expanded: true,
    });

    // The title of the app, the podcast and its author go first.
    for (let presses = 0; presses < 4; presses += 1) {
      await page.keyboard.press('Tab');
    }
    await expect(collapsed).toBeFocused();
    await expect(collapsed).toHaveCSS('outline-style', 'solid');

    await page.keyboard.press('Enter');
    await expect(expanded).toBeFocused();
    expect(await isCut(description)).toBe(false);

    await page.keyboard.press('Space');
    await expect(collapsed).toBeFocused();
    expect(await isCut(description)).toBe(true);
  });
});

/** The list, with another description for Song Exploder. */
function listWithDescription(description: string) {
  const entry = topPodcasts.feed.entry.map((podcast) =>
    podcast.id.attributes['im:id'] === '788236947'
      ? { ...podcast, summary: { label: description } }
      : podcast,
  );
  return http.get(topPodcastsUrl, () =>
    HttpResponse.json({ feed: { ...topPodcasts.feed, entry } }),
  );
}

/** Whether part of its text does not fit in its box, and so it is not seen. */
function isCut(locator: Locator) {
  return locator.evaluate(
    (element) => element.scrollHeight > element.clientHeight,
  );
}

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  const found = await locator.boundingBox();
  if (!found) throw new Error('It is not on the page');
  return found;
}

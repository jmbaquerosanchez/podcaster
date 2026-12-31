import type { Locator, Page } from '@playwright/test';
import { delay, http, HttpResponse, type RequestHandler } from 'msw';
import topPodcasts from '../src/test/apple/topPodcasts.json' with { type: 'json' };
import { podcastDetailRequest, topPodcastsUrl } from '../src/test/handlers';
import { expect, test } from './fixtures';

test.describe('changing view', () => {
  test('the view that a link opens is seen from the top', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('listitem')).toHaveCount(100);
    await scrollToTheEnd(page);
    await page.getByRole('link', { name: /^Song Exploder/ }).click();
    await expectFromTheTop(page, 'Song Exploder');

    await scrollToTheEnd(page);
    await page.getByRole('link', { name: 'Podcaster' }).click();
    await expectFromTheTop(page, 'Top music podcasts');
  });

  test('the new view is seen from the top even if its heading does not fit on the screen', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 640, height: 320 });
    await page.goto('/');

    await page.getByRole('link', { name: /^Song Exploder/ }).click();

    await expectFromTheTop(page, 'Song Exploder');
  });

  // The one of the page that the server sent is taken over by React, instead of adding another.
  test('the description for the preview of a link changes with the view, and there is only one', async ({
    page,
    network,
  }) => {
    const entry = topPodcasts.feed.entry.map((podcast) => ({
      ...podcast,
      summary: { label: 'First line.\r\n\r\nSecond line.' },
    }));
    network.use(
      http.get(topPodcastsUrl, () => HttpResponse.json({ feed: { entry } })),
    );
    const description = page.locator('meta[name="description"]');
    await page.goto('/podcast/788236947');
    await expect(description).toHaveAttribute(
      'content',
      'First line. Second line.',
    );

    await page.getByRole('link', { name: 'Hans Zimmer - Dune' }).click();

    await expect(page).toHaveTitle('Hans Zimmer - Dune | Podcaster');
    await expect(description).toHaveCount(1);
    await expect(description).toHaveAttribute(
      'content',
      /^Dune Part 3 comes out/,
    );
  });
});

test.describe('going back and forward', () => {
  test('each view is where it was, with the focus on the link that was opened', async ({
    page,
  }) => {
    await page.goto('/');
    const card = page.getByRole('link', { name: /^Song Exploder/ });
    const { list, podcast } = await openAnEpisode(page, card);

    await page.goBack();
    await expect(podcast.link).toBeFocused();
    await expect.poll(() => scrolled(page)).toBe(podcast.position);

    await page.goBack();
    await expect(card).toBeFocused();
    await expect.poll(() => scrolled(page)).toBe(list.position);

    await page.goForward();
    await expect(podcast.link).toBeFocused();
    await expect.poll(() => scrolled(page)).toBe(podcast.position);
  });

  test('two views at once, it is also where it was', async ({ page }) => {
    await page.goto('/');
    const card = page.getByRole('link', { name: /^Song Exploder/ });
    const { list } = await openAnEpisode(page, card);

    await page.evaluate(() => {
      history.go(-2);
    });

    await expect(card).toBeFocused();
    await expect.poll(() => scrolled(page)).toBe(list.position);
  });

  test('the name of the view is announced, because the focus is not on its heading', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /^Song Exploder/ }).click();
    await expectFromTheTop(page, 'Song Exploder');
    const announcement = page.getByRole('status').last();
    await expect(announcement).toBeEmpty();

    await page.goBack();

    await expect(announcement).toHaveText('Top music podcasts');
  });

  test('a view in which no link was opened is seen from the top', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /^Song Exploder/ }).click();
    await expectFromTheTop(page, 'Song Exploder');
    await scrollToTheEnd(page);
    await page.goBack();
    await expect(
      page.getByRole('link', { name: /^Song Exploder/ }),
    ).toBeFocused();

    await page.goForward();

    await expectFromTheTop(page, 'Song Exploder');
  });

  test('if the link is not there any more, the view is seen from the top', async ({
    page,
    network,
  }) => {
    await page.clock.install();
    await page.goto('/');
    const card = page.getByRole('link', { name: /^Song Exploder/ });
    await openAnEpisode(page, card);
    const entry = topPodcasts.feed.entry.filter(
      ({ id }) => id.attributes['im:id'] !== '788236947',
    );
    network.use(
      http.get(topPodcastsUrl, () => HttpResponse.json({ feed: { entry } })),
    );
    await page.clock.fastForward('05:01');

    await page.evaluate(() => {
      history.go(-2);
    });

    await expectFromTheTop(page, 'Top music podcasts');
  });
});

test.describe('navigation indicator', () => {
  test('is shown at the top of the window, over what is there, even far down the list', async ({
    page,
    network,
  }) => {
    const answer = hold(network, podcastDetailRequest('788236947'));
    await page.goto('/');
    await scrollToTheEnd(page);
    const { width = 0 } = page.viewportSize() ?? {};
    // Its card is not on the screen, and Playwright would go up to click it.
    await page
      .getByRole('link', { name: /^Song Exploder/ })
      .evaluate((card: HTMLElement) => {
        card.click();
      });

    await expect(indicator(page)).toBeVisible();
    const box = await indicator(page).boundingBox();
    expect(box).toMatchObject({ x: 0, y: 0 });
    // On desktop, the place of the scrollbar is not part of it.
    expect(box?.width).toBeGreaterThan(width - 20);
    expect(box?.height).toBeLessThan(8);
    expect(await scrolled(page)).toBeGreaterThan(0);

    answer();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(indicator(page)).toBeHidden();
  });

  test('is also shown when going back and forward', async ({
    page,
    network,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /^Song Exploder/ }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('listitem')).toHaveCount(100);
    const answer = hold(network, podcastDetailRequest('788236947'));

    await page.goForward();

    await expect(indicator(page)).toBeVisible();
    answer();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(indicator(page)).toBeHidden();
  });

  test('is shown while the server prepares the new view, with the previous one on the screen', async ({
    page,
    network,
  }) => {
    await page.goto('/podcast/788236947');
    const answer = hold(network, topPodcastsUrl);

    await page.getByRole('link', { name: 'Podcaster' }).click();

    await expect(indicator(page)).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Song Exploder',
    );

    answer();
    await expect(page.getByRole('listitem')).toHaveCount(100);
    await expect(indicator(page)).toBeHidden();
  });

  test('the announcement of the load is not interrupted while a podcast opens', async ({
    page,
    network,
  }) => {
    const answer = hold(network, podcastDetailRequest('788236947'));
    await page.goto('/');
    const announced = await page
      .getByRole('banner')
      .getByRole('status')
      .evaluateHandle((status) => {
        const texts: (string | null)[] = [];
        new MutationObserver(() => {
          const text = status.textContent;
          if (text !== texts.at(-1)) texts.push(text);
        }).observe(status, {
          childList: true,
          characterData: true,
          subtree: true,
        });
        return texts;
      });

    await page.getByRole('link', { name: /^Song Exploder/ }).click();
    await expect(indicator(page)).toBeVisible();
    answer();

    await expect(page.getByRole('table')).toBeVisible();
    // It waits for the data and for the code of the view. If the text went away in between, a screen
    // reader would say it twice.
    await expect.poll(() => announced.jsonValue()).toEqual(['Loading', '']);
  });

  test('nothing moves when it appears or goes away', async ({
    page,
    network,
  }) => {
    await page.goto('/podcast/1043486594');
    const answer = hold(network, topPodcastsUrl);
    const header = page.getByRole('banner');
    const heading = page.getByRole('heading', { level: 1 });
    const before = {
      header: await header.boundingBox(),
      heading: await heading.boundingBox(),
    };

    await page.getByRole('link', { name: 'Podcaster' }).click();

    await expect(indicator(page)).toBeVisible();
    expect(await header.boundingBox()).toEqual(before.header);
    expect(await heading.boundingBox()).toEqual(before.heading);

    answer();
    await expect(page.getByRole('listitem')).toHaveCount(100);
    await expect(indicator(page)).toBeHidden();
    expect(await header.boundingBox()).toEqual(before.header);
  });

  test('is animated, unless the user has asked for less motion', async ({
    page,
    network,
  }) => {
    network.use(
      http.get(podcastDetailRequest('788236947'), () => delay('infinite')),
    );
    await page.goto('/');
    await page.getByRole('link', { name: /^Song Exploder/ }).click();
    await expect(indicator(page)).toBeVisible();
    const animations = () =>
      indicator(page).evaluate((shown) => shown.getAnimations().length);
    expect(await animations()).toBeGreaterThan(0);

    await page.emulateMedia({ reducedMotion: 'reduce' });

    await expect.poll(animations).toBe(0);
    await expect(indicator(page)).toBeVisible();
  });
});

function indicator(page: Page) {
  return page.getByRole('progressbar', { name: 'Loading', exact: true });
}

/** Leaves a request of the server waiting until the returned function is called. */
function hold(
  network: { use: (...added: RequestHandler[]) => void },
  request: Parameters<typeof http.get>[0],
) {
  let answer!: () => void;
  const answered = new Promise<void>((resolve) => {
    answer = resolve;
  });
  // Without a response of its own, the request goes on to its fixed one.
  network.use(http.get(request, () => answered));
  return answer;
}

async function scrollToTheEnd(page: Page) {
  const scrolled = await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
    return window.scrollY;
  });
  expect(scrolled).toBeGreaterThan(0);
}

async function expectFromTheTop(page: Page, heading: string) {
  const title = page.getByRole('heading', { level: 1, name: heading });
  await expect(title).toBeFocused();
  // Time for Chrome to move the page on its own, as it does when going back.
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
}

function scrolled(page: Page) {
  return page.evaluate(() => Math.round(window.scrollY));
}

/** Opens a podcast from the list and one of its episodes. Returns where each view was left. */
async function openAnEpisode(page: Page, card: Locator) {
  await expect(page.getByRole('listitem')).toHaveCount(100);
  await page.evaluate(() => {
    window.scrollTo(0, 60);
  });
  await card.scrollIntoViewIfNeeded();
  const list = { position: await scrolled(page) };
  expect(list.position).toBeGreaterThan(0);
  await card.click();

  const link = page.getByRole('table').getByRole('link').last();
  await link.scrollIntoViewIfNeeded();
  const podcast = { link, position: await scrolled(page) };
  expect(podcast.position).toBeGreaterThan(0);
  await link.click();
  await expect(page).toHaveURL(/\/episode\//);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  return { list, podcast };
}

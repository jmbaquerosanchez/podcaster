import type { Locator, Page } from '@playwright/test';
import { delay, http, HttpResponse } from 'msw';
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
  test('is shown in each navigation, also when going back and forward', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/');
    await expect(page.getByRole('listitem')).toHaveCount(100);
    await page.getByRole('link', { name: /^Song Exploder/ }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(indicator(page)).toBeHidden();
    // From here on, time only passes when the test says so.
    await page.clock.pauseAt(Date.now() + 60_000);

    await page.goBack();
    await expect(page.getByRole('listitem')).toHaveCount(100);
    await expect(indicator(page)).toBeVisible();
    await page.clock.runFor(300);
    await expect(indicator(page)).toBeHidden();

    await page.goForward();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(indicator(page)).toBeVisible();
    await page.clock.runFor(300);
    await expect(indicator(page)).toBeHidden();
  });

  test('going back and forward at once, it is shown until 300 ms after the last navigation', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/');
    await page.getByRole('link', { name: /^Song Exploder/ }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(indicator(page)).toBeHidden();
    await page.clock.pauseAt(Date.now() + 60_000);

    await page.goBack();
    await expect(page.getByRole('listitem')).toHaveCount(100);
    await page.clock.runFor(200);
    await page.goForward();
    await expect(page.getByRole('table')).toBeVisible();

    await page.clock.runFor(299);
    await expect(indicator(page)).toBeVisible();
    await page.clock.runFor(1);
    await expect(indicator(page)).toBeHidden();
  });

  test('is shown while the server prepares the new view, with the previous one on the screen', async ({
    page,
    network,
  }) => {
    let answer!: () => void;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    await page.goto('/podcast/788236947');
    // Without a response of its own, the request goes on to its fixed one.
    network.use(http.get(topPodcastsUrl, () => answered));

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
  }) => {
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

    await expect(page.getByRole('table')).toBeVisible();
    // It waits for the data and for the code of the view. If the text went away in between, a screen
    // reader would say it twice.
    await expect.poll(() => announced.jsonValue()).toEqual(['Loading', '']);
  });

  test('is in the top right corner, and nothing moves when it goes away', async ({
    page,
    network,
  }) => {
    let answer!: () => void;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    // Its animation changes its size.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/podcast/1043486594');
    // Without a response of its own, the request goes on to its fixed one.
    network.use(http.get(topPodcastsUrl, () => answered));
    const header = page.getByRole('banner');
    const title = page.getByRole('link', { name: 'Podcaster' });
    await title.click();
    await expect(indicator(page)).toBeVisible();
    const before = {
      header: await header.boundingBox(),
      title: await title.boundingBox(),
    };
    const box = await indicator(page).boundingBox();
    expect(box && box.x + box.width).toBe(
      before.header && before.header.x + before.header.width,
    );

    answer();
    await expect(page.getByRole('listitem')).toHaveCount(100);
    await expect(indicator(page)).toBeHidden();

    expect(await header.boundingBox()).toEqual(before.header);
    expect(await title.boundingBox()).toEqual(before.title);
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
  return page
    .getByRole('banner')
    .getByRole('progressbar', { name: 'Loading', exact: true });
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

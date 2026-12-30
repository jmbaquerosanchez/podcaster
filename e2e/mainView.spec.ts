import type { Page } from '@playwright/test';
import { http, HttpResponse } from 'msw';
import topPodcasts from '../src/test/apple/topPodcasts.json' with { type: 'json' };
import { topPodcastsUrl } from '../src/test/handlers';
import { expect, test } from './fixtures';

for (const { width, columns } of [
  { width: 320, columns: 1 },
  { width: 600, columns: 2 },
  { width: 800, columns: 3 },
  { width: 1280, columns: 4 },
  { width: 2560, columns: 4 },
]) {
  test(`at ${String(width)} pixels, the cards per row are ${String(columns)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');

    const cards = await cardBoxes(page);

    const firstRow = cards.filter(({ y }) => y === cards[0]?.y);
    expect(firstRow).toHaveLength(columns);
  });
}

test('all the cards are the same size, whatever the length of their texts', async ({
  page,
}) => {
  await page.goto('/');

  const cards = await cardBoxes(page);

  expect(cards).toHaveLength(100);
  const { width, height } = cards[0] ?? {};
  for (const card of cards) expect(card).toMatchObject({ width, height });
});

test('on entering, only the images near the screen are requested, and the others when the user gets close', async ({
  page,
}) => {
  const requested: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'image') requested.push(request.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  const cards = page.getByRole('listitem');
  await expect(cards).toHaveCount(100);
  const images = await cards
    .locator('img')
    .evaluateAll((all: HTMLImageElement[]) =>
      all.map((image) => ({
        url: image.src,
        loading: image.loading,
        onScreen: image.getBoundingClientRect().top < window.innerHeight,
      })),
    );
  const last = images.at(-1)?.url;

  for (const { url, loading } of images.filter(({ onScreen }) => onScreen)) {
    expect(requested).toContain(url);
    // With "lazy" they are also requested, but not until Chrome has laid out the page.
    expect(loading).toBe('eager');
  }
  // Chrome decides how many are near.
  expect(requested.length).toBeLessThan(50);
  expect(requested).not.toContain(last);

  await cards.last().scrollIntoViewIfNeeded();

  await expect.poll(() => requested).toContain(last);
});

test('a card opens its podcast without reloading the document', async ({
  page,
}) => {
  await page.goto('/');
  let reloads = 0;
  page.on('domcontentloaded', () => (reloads += 1));

  await page.getByRole('link', { name: /^Song Exploder/ }).click();

  await expect(page).toHaveURL('/podcast/788236947');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Song Exploder',
  );
  expect(reloads).toBe(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the whole list can be read, and each card leads to its podcast', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Top music podcasts' }),
    ).toBeAttached();
    const shown = await page
      .getByRole('listitem')
      .getByRole('link')
      .evaluateAll((links) =>
        links.map((link) => ({
          path: link.getAttribute('href'),
          texts: [...link.querySelectorAll('p')].map((p) => p.textContent),
        })),
      );
    expect(shown).toEqual(
      topPodcasts.feed.entry.map((podcast) => ({
        path: `/podcast/${podcast.id.attributes['im:id']}`,
        texts: [
          podcast['im:name'].label,
          `Author: ${podcast['im:artist'].label}`,
        ],
      })),
    );
  });
});

test('what is typed in the filter before the JavaScript arrives is applied when it does', async ({
  page,
}) => {
  let runScript!: () => void;
  const scriptHeld = new Promise<void>((resolve) => {
    runScript = resolve;
  });
  await page.route('**/*.js', async (route) => {
    await scriptHeld;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const field = page.getByRole('searchbox');
  await field.fill('tiesto');
  await expect(page.getByRole('listitem')).toHaveCount(100);

  runScript();

  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(field).toHaveValue('tiesto');
});

test('scrolling while the page becomes interactive is not undone', async ({
  page,
}) => {
  // A little in each frame from the beginning, as a user would do.
  await page.addInitScript(() => {
    const jumps: { from: number; to: number }[] = [];
    let last = 0;
    const scroll = () => {
      if (window.scrollY < last) jumps.push({ from: last, to: window.scrollY });
      window.scrollBy(0, 10);
      last = window.scrollY;
      requestAnimationFrame(scroll);
    };
    requestAnimationFrame(scroll);
    Object.assign(window, { jumps });
  });

  await page.goto('/');
  // The view changes without reloading, so the page was already interactive.
  await page.waitForTimeout(500);

  expect(
    await page.evaluate(() => (window as unknown as { jumps: unknown }).jumps),
  ).toEqual([]);
});

test.describe('coming back to the list', () => {
  test('nothing is asked for during five minutes', async ({ page }) => {
    await page.clock.install();
    const asked: string[] = [];
    page.on('request', (request) => {
      const { pathname } = new URL(request.url());
      if (pathname === '/_root.data') asked.push(pathname);
    });
    const podcast = page.getByRole('link', { name: /^Song Exploder/ });
    await page.goto('/');

    // The first time, with the list that came in the page.
    await podcast.click();
    await expect(page.getByRole('table')).toBeVisible();
    await page.getByRole('link', { name: 'Podcaster' }).click();
    await expect(page.getByRole('listitem')).toHaveCount(100);
    expect(asked).toHaveLength(0);

    await podcast.click();
    await expect(page.getByRole('table')).toBeVisible();
    await page.clock.fastForward('05:01');
    await page.goBack();
    await expect(page.getByRole('listitem')).toHaveCount(100);
    expect(asked).toHaveLength(1);
  });

  test.describe('after an error', () => {
    // Chrome writes the page with a 500 to the console, and the server its error.
    test.use({ cleanConsole: false });

    for (const path of ['/', '/?q=tiesto']) {
      test(`in ${path}, the link of the header asks for the list again`, async ({
        page,
        network,
      }) => {
        let fails = true;
        network.use(
          http.get(topPodcastsUrl, () =>
            fails ? HttpResponse.json({}, { status: 503 }) : undefined,
          ),
        );
        await page.goto(path);
        await expect(page.getByRole('alert')).toBeVisible();
        fails = false;

        await page.getByRole('link', { name: 'Podcaster' }).click();

        await expect(page.getByRole('listitem')).toHaveCount(100);
      });
    }
  });
});

test.describe('getting to the list without a connection', () => {
  // Chrome writes the failed request to the console.
  test.use({ cleanConsole: false });

  test('shows the sentence, and the app is still usable', async ({
    page,
    context,
  }) => {
    await page.goto('/podcast/788236947', { waitUntil: 'networkidle' });
    await context.setOffline(true);

    await page.getByRole('link', { name: 'Podcaster' }).click();

    await expect(page.getByRole('alert')).toHaveText(
      'Something went wrong. Please try again later.',
    );
    await expect(
      page.getByRole('heading', { name: 'Top music podcasts' }),
    ).toBeFocused();
  });
});

test('the keyboard reaches the filter, which shows the focus', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('listitem')).toHaveCount(100);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const field = page.getByRole('searchbox', { name: 'Filter podcasts' });
  await expect(field).toBeFocused();
  await expect(field).toHaveCSS('outline-style', 'solid');
  await page.keyboard.type('tiesto');

  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(field).toBeFocused();
});

test('the field stays in place when the number of podcasts changes', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('listitem')).toHaveCount(100);
  const field = page.getByRole('searchbox');
  const before = await field.boundingBox();

  await field.fill('tiesto');

  await expect(page.getByRole('listitem')).toHaveCount(1);
  expect(await field.boundingBox()).toEqual(before);
});

test.describe('the filter is in the URL', () => {
  test('it survives reloading, and coming back from a podcast', async ({
    page,
  }) => {
    await page.goto('/');
    const field = page.getByRole('searchbox');
    const cards = page.getByRole('listitem');
    await field.fill('song expl');
    await expect(page).toHaveURL('/?q=song+expl');

    await page.reload();
    await expect(cards).toHaveCount(1);
    await expect(field).toHaveValue('song expl');

    await cards.getByRole('link').click();
    await expect(page.getByRole('table')).toBeVisible();
    await page.goBack();
    await expect(cards).toHaveCount(1);
    await expect(field).toHaveValue('song expl');
  });

  test('changing it asks the server for nothing, and going back does not go letter by letter', async ({
    page,
  }) => {
    await page.clock.install();
    await page.goto('/podcast/788236947');
    await page.getByRole('link', { name: 'Podcaster' }).click();
    const field = page.getByRole('searchbox');
    const cards = page.getByRole('listitem');
    await expect(cards).toHaveCount(100);
    const asked: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'fetch') asked.push(request.url());
    });
    // Also when the list is old enough to be asked for again on coming back to it.
    await page.clock.fastForward('05:01');

    await field.pressSequentially('tiesto');
    await expect(page).toHaveURL('/?q=tiesto');
    await expect(cards).toHaveCount(1);
    await field.clear();
    await expect(page).toHaveURL('/');
    await expect(cards).toHaveCount(100);
    expect(asked).toEqual([]);

    await page.goBack();
    await expect(page).toHaveURL('/podcast/788236947');
  });

  test('typing fast, or in the middle of the text, loses no letters', async ({
    page,
  }) => {
    await page.goto('/');
    const field = page.getByRole('searchbox');
    await expect(page.getByRole('listitem')).toHaveCount(100);
    await field.focus();

    // All in one go, without waiting for the page between a letter and the next one.
    await page.keyboard.type('song exer');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.type('plod');

    await expect(field).toHaveValue('song exploder');
    await expect(page).toHaveURL('/?q=song+exploder');
    await expect(page.getByRole('listitem')).toHaveCount(1);
  });
});

async function cardBoxes(page: Page) {
  const cards = page.getByRole('listitem').getByRole('link');
  await expect(cards.first()).toBeVisible();
  return cards.evaluateAll((links) =>
    links.map((link) => {
      const { y, width, height } = link.getBoundingClientRect();
      return { y, width: Math.round(width), height };
    }),
  );
}

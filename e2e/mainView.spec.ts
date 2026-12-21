import type { Locator, Page } from '@playwright/test';
import { delay, http } from 'msw';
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

test('the cards take the place of those of the skeleton, with the same size', async ({
  page,
  network,
}) => {
  let answer!: () => void;
  const answered = new Promise<void>((resolve) => {
    answer = resolve;
  });
  // Without a response of its own, the request goes on to its fixed one.
  network.use(http.get(topPodcastsUrl, () => answered));
  await page.goto('/');
  // Screen readers ignore the skeleton, so its cards are not found unless the hidden ones are included.
  const skeleton = page.getByRole('listitem', { includeHidden: true });
  await expect(skeleton).toHaveCount(100);
  await expect(page.getByRole('listitem')).toHaveCount(0);
  const before = await shapes(skeleton);

  answer();

  const cards = page.getByRole('listitem');
  await expect(cards).toHaveCount(100);
  expect(await shapes(cards)).toEqual(before);
});

test('the skeleton is animated, unless the user has asked for less motion', async ({
  page,
  network,
}) => {
  network.use(http.get(topPodcastsUrl, () => delay('infinite')));
  await page.goto('/');
  await expect(page.getByRole('listitem', { includeHidden: true })).toHaveCount(
    100,
  );
  const animations = () => page.evaluate(() => document.getAnimations().length);
  expect(await animations()).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });

  await expect.poll(animations).toBe(0);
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

test('reloading shows the podcasts without asking Apple again', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  const requestsForTheList = () =>
    requests.filter((url) => url === topPodcastsUrl);
  await page.goto('/');
  await expect(page.getByRole('listitem')).toHaveCount(100);
  expect(requestsForTheList()).toHaveLength(1);

  await page.reload({ waitUntil: 'networkidle' });

  await expect(page.getByRole('listitem')).toHaveCount(100);
  expect(requestsForTheList()).toHaveLength(1);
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

test('reloading empties the filter', async ({ page }) => {
  await page.goto('/');
  const field = page.getByRole('searchbox');
  await field.fill('tiesto');
  await expect(page.getByRole('listitem')).toHaveCount(1);

  await page.reload();

  await expect(page.getByRole('listitem')).toHaveCount(100);
  await expect(field).toHaveValue('');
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

/** Where each card and each of its parts is, and how big they are. */
function shapes(items: Locator) {
  return items.evaluateAll((elements) =>
    elements.map((item) =>
      [...item.querySelectorAll(':scope > *, :scope > * > *')].map((part) => {
        const { x, y, width, height } = part.getBoundingClientRect();
        return { x, y, width, height };
      }),
    ),
  );
}

import type { Locator, Page } from '@playwright/test';
import { http, HttpResponse } from 'msw';
import songExploder from '../src/test/apple/songExploder.json' with { type: 'json' };
import { imagesUrl, podcastDetailRequest } from '../src/test/handlers';
import { expect, test } from './fixtures';
import { horizontalOverflow } from './horizontalOverflow';
import { silence } from './silence';

/** Apple gives the audio of its episodes with http://, and the app asks for it with https://. */
const opera = {
  path: '/podcast/1043486594/episode/1000375866321',
  title: 'ETO Podcast, Episode 2: A virtual tour of our rehearsal rooms',
  audioUrl: 'https://perseupolis.com/ETOpodcastEpisode2.mp3',
};

const dunePath = '/podcast/788236947/episode/1000806471007';

test.beforeEach(({ network }) => {
  network.use(
    // Long enough not to end during the test.
    http.get(opera.audioUrl, () =>
      HttpResponse.arrayBuffer(silence(60), {
        headers: { 'Content-Type': 'audio/wav' },
      }),
    ),
  );
});

test('the description keeps its line breaks', async ({ page }) => {
  await page.goto(dunePath);
  const description = page.getByText(/^Dune Part 3 comes out/);

  expect(await description.innerText()).toContain(
    'for his score.\nFor more info',
  );
});

test('a description in HTML keeps the lines of its author', async ({
  page,
  network,
}) => {
  network.use(
    duneDescribedAs(
      '<div>First line</div><div>Second line<br>Third line</div>',
    ),
  );
  await page.goto(dunePath);
  const description = page.getByText('First line').locator('..');

  expect(await description.innerText()).toBe(
    'First line\nSecond line\nThird line',
  );
});

test('an image in the description fits in the width of the screen', async ({
  page,
  network,
}) => {
  // The fixed response of the images of Apple is 340 pixels wide.
  network.use(
    duneDescribedAs(
      `<img src="${imagesUrl}/image/thumb/cover.png" alt="Cover">`,
    ),
  );
  await page.goto(dunePath);
  const image = page.getByRole('img', { name: 'Cover' });
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.complete))
    .toBe(true);

  expect(await horizontalOverflow(page)).toBe(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the episode can be read whole, and its player is there', async ({
    page,
  }) => {
    await page.goto(dunePath);

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Hans Zimmer - Dune',
    );
    await expect(page.getByText(/^Dune Part 3 comes out/)).toBeVisible();
    await expect(page.getByText(/^Song Exploder is a podcast/)).toBeVisible();
    await expect(page.getByLabel('Hans Zimmer - Dune')).toBeVisible();
  });
});

test.describe('opening it from its podcast without a connection', () => {
  // Chrome writes to the console that it cannot get the audio.
  test.use({ cleanConsole: false });

  test('shows it, because everything came with the podcast', async ({
    page,
    context,
  }) => {
    const episodeView = page.waitForResponse(/\/assets\/episode-/);
    await page.goto('/podcast/788236947');
    await (await episodeView).finished();
    await context.setOffline(true);

    await page.getByRole('link', { name: 'Hans Zimmer - Dune' }).click();

    await expect(
      page.getByRole('heading', { name: 'Hans Zimmer - Dune' }),
    ).toBeFocused();
    await expect(page.getByText(/^Dune Part 3 comes out/)).toBeVisible();
  });
});

test('the keyboard reaches the player, shows the focus and plays the episode, which loads with the content security policy', async ({
  page,
}) => {
  await page.goto(opera.path);
  const player = page.getByLabel(opera.title);
  await expect(player).toBeVisible();

  // The title of the app, the podcast and its author go first.
  for (let presses = 0; presses < 4; presses += 1) {
    await page.keyboard.press('Tab');
  }
  await expect(player).toBeFocused();
  await expect(player).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');

  await expectPlaying(player);
});

test('the audio is not downloaded until it is played', async ({ page }) => {
  const audioRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url() === opera.audioUrl) audioRequests.push(request.url());
  });
  await page.goto(opera.path);
  const player = page.getByLabel(opera.title);
  await expect(player).toBeVisible();
  // Time for the browser to ask for it on its own, if it was going to.
  await page.waitForTimeout(500);
  expect(audioRequests).toEqual([]);

  await play(page, player);

  expect(audioRequests).not.toEqual([]);
});

test('leaving the view stops the audio', async ({ page }) => {
  await page.goto(opera.path);
  const player = page.getByLabel(opera.title);
  await play(page, player);
  const audio = await player.elementHandle();

  await page.getByRole('link', { name: 'podcast – Opera that moves' }).click();
  await expect(page.getByRole('table')).toBeVisible();

  expect(
    await audio.evaluate((element: HTMLAudioElement) => element.paused),
  ).toBe(true);
});

/** Gives that description to Dune, the first episode of Song Exploder. */
function duneDescribedAs(description: string) {
  const [podcast, first, ...others] = songExploder.results;
  return http.get(podcastDetailRequest('788236947'), () =>
    HttpResponse.json({
      results: [podcast, { ...first, description }, ...others],
    }),
  );
}

/** Plays the episode with the keyboard, as a person would, so that Chrome lets it sound. */
async function play(page: Page, player: Locator) {
  await expect(player).toBeVisible();
  await player.focus();
  await page.keyboard.press('Enter');
  await expectPlaying(player);
}

async function expectPlaying(player: Locator) {
  await expect
    .poll(() =>
      player.evaluate(
        (element: HTMLAudioElement) => !element.paused && element.currentTime,
      ),
    )
    .toBeGreaterThan(0);
}

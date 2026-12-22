import type { Locator, Page } from '@playwright/test';
import { http, HttpResponse } from 'msw';
import { expect, test } from './fixtures';
import { silence } from './silence';

/** Apple gives the audio of its episodes with http://, and the app asks for it with https://. */
const opera = {
  path: '/podcast/1043486594/episode/1000375866321',
  title: 'ETO Podcast, Episode 2: A virtual tour of our rehearsal rooms',
  audioUrl: 'https://perseupolis.com/ETOpodcastEpisode2.mp3',
};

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
  await page.goto('/podcast/788236947/episode/1000806471007');
  const description = page.getByText(/^Dune Part 3 comes out/);

  expect(await description.innerText()).toContain(
    'for his score.\nFor more info',
  );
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

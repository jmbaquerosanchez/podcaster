import { http, HttpResponse } from 'msw';
import topPodcasts from '../src/test/apple/topPodcasts.json' with { type: 'json' };
import { apiUrl, topPodcastsUrl } from '../src/test/handlers';
import { expect, test } from './fixtures';

const unanswered = `${apiUrl}/unanswered`;

test.describe('network guard', () => {
  // Chrome also writes the blocked request to the console. Without this, the test that expects a
  // failure would pass because of the console guard.
  test.use({ cleanConsole: false });

  test('a request gets its fixed response', async ({ page, network }) => {
    network.use(http.get(unanswered, () => HttpResponse.json({ id: 42 })));
    await page.goto('/');

    const body = await page.evaluate(
      async (url) => (await fetch(url)).json() as Promise<unknown>,
      unanswered,
    );

    expect(body).toEqual({ id: 42 });
  });

  test('a request of the server gets the response of the test too', async ({
    page,
    network,
  }) => {
    const [first] = topPodcasts.feed.entry;
    network.use(
      http.get(topPodcastsUrl, () =>
        HttpResponse.json({ feed: { entry: [first] } }),
      ),
    );

    await page.goto('/');

    await expect(page.getByRole('listitem')).toHaveCount(1);
  });

  test.fail(
    'a request of the server without a fixed response also fails the test',
    async () => {
      // The server runs in this process.
      await fetch(unanswered).catch(() => undefined);
    },
  );

  test.fail(
    'a request without a fixed response fails the test, even if the code catches the error',
    async ({ page }) => {
      await page.goto('/');
      await page.evaluate(
        (url) =>
          fetch(url).then(
            () => undefined,
            () => undefined,
          ),
        unanswered,
      );
    },
  );
});

test.describe('console guard', () => {
  test.fail(
    'anything written to the console fails the test',
    async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => {
        console.info('unexpected');
      });
    },
  );

  test.fail(
    'anything the server logs fails the test',
    async ({ page, network }) => {
      const [first] = topPodcasts.feed.entry;
      // The podcast that is not valid is logged and left out.
      network.use(
        http.get(topPodcastsUrl, () =>
          HttpResponse.json({ feed: { entry: [first, {}] } }),
        ),
      );
      await page.goto('/');
      await expect(page.getByRole('listitem')).toHaveCount(1);
    },
  );

  test.fail('an uncaught error fails the test', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error('unexpected');
      });
    });
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
  });
});

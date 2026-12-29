import { once } from 'node:events';
import { createServer, type AddressInfo } from 'node:net';
import AxeBuilder from '@axe-core/playwright';
import { delay, http, HttpResponse, type RequestHandler } from 'msw';
import type { Page } from '@playwright/test';
import songExploder from '../src/test/apple/songExploder.json' with { type: 'json' };
import {
  apiUrl,
  podcastDetailRequest,
  topPodcastsUrl,
} from '../src/test/handlers';
import { expect, test } from './fixtures';
import { horizontalOverflow } from './horizontalOverflow';

const wcag22aa = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

interface View {
  name: string;
  path: string;
  heading: string;
  content: string;
  /** What is typed in the filter after opening the view. */
  filter?: string;
  responses?: RequestHandler[];
  /** Whether an error is written to the console on purpose. */
  logsError?: boolean;
}

const views: View[] = [
  {
    name: 'the main view',
    path: '/',
    heading: 'Top music podcasts',
    content: 'Song Exploder',
  },
  {
    name: 'the main view when no podcast matches the filter',
    path: '/',
    filter: 'zzz',
    heading: 'Top music podcasts',
    content: 'No podcasts match your filter',
  },
  {
    name: 'the main view when Apple fails',
    path: '/',
    heading: 'Top music podcasts',
    content: 'Something went wrong. Please try again later.',
    logsError: true,
    responses: [
      http.get(topPodcastsUrl, () => HttpResponse.json({}, { status: 503 })),
    ],
  },
  {
    name: 'a podcast',
    path: '/podcast/788236947',
    heading: 'Song Exploder',
    content: 'Showing the latest 20',
  },
  {
    name: 'a podcast out of the list, without a description',
    path: '/podcast/1043486594',
    heading: 'podcast – Opera that moves',
    content: 'Autumn 2015 season podcast',
  },
  {
    name: 'a podcast without episodes',
    path: '/podcast/788236947',
    heading: 'Song Exploder',
    content: 'No episodes available',
    responses: [
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({ results: songExploder.results.slice(0, 1) }),
      ),
    ],
  },
  {
    name: 'a podcast when Apple fails',
    path: '/podcast/788236947',
    heading: 'Podcast',
    content: 'Something went wrong. Please try again later.',
    logsError: true,
    responses: [
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    ],
  },
  {
    name: 'an episode',
    path: '/podcast/788236947/episode/1000806471007',
    heading: 'Hans Zimmer - Dune',
    content: 'Hans Zimmer - Dune',
  },
  {
    name: 'an episode without a description',
    path: '/podcast/788236947/episode/1000806471007',
    heading: 'Hans Zimmer - Dune',
    content: 'Hans Zimmer - Dune',
    responses: [
      http.get(podcastDetailRequest('788236947'), () => {
        const [podcast, first, ...others] = songExploder.results;
        return HttpResponse.json({
          results: [podcast, { ...first, description: undefined }, ...others],
        });
      }),
    ],
  },
  {
    name: 'an episode with a description in HTML',
    path: '/podcast/788236947/episode/1000805166323',
    heading: 'Madison Cunningham - My Full Name',
    content: 'songexploder.net/madison-cunningham',
  },
  {
    name: 'an episode when Apple fails',
    path: '/podcast/788236947/episode/1000806471007',
    heading: 'Episode',
    content: 'Something went wrong. Please try again later.',
    logsError: true,
    responses: [
      http.get(podcastDetailRequest('788236947'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    ],
  },
  {
    name: 'an episode that does not exist',
    path: '/podcast/788236947/episode/1000000000000',
    heading: 'Not found',
    content: 'See the top podcasts',
  },
  {
    name: 'a podcast that does not exist',
    path: '/podcast/404',
    heading: 'Not found',
    content: 'See the top podcasts',
  },
  {
    name: 'a page that does not exist',
    path: '/does/not/exist',
    heading: 'Not found',
    content: 'See the top podcasts',
  },
];

for (const view of views) {
  const {
    name,
    heading,
    content,
    filter,
    responses = [],
    logsError = false,
  } = view;

  test.describe(name, () => {
    test.use({ cleanConsole: !logsError });

    test.beforeEach(({ network }) => {
      network.use(...responses);
    });

    test('opens directly by its URL, without violations of WCAG 2.2 AA', async ({
      page,
    }) => {
      await open(page, view);
      await expect(
        page.getByRole('heading', { level: 1, name: heading }),
      ).toBeAttached();
      await expect(page.getByText(content, { exact: true })).toBeVisible();

      const { violations } = await new AxeBuilder({ page })
        .withTags(wcag22aa)
        .analyze();

      expect(violations).toEqual([]);
    });

    test('does not scroll sideways', async ({ page }) => {
      await open(page, view);
      await expect(page.getByText(content, { exact: true })).toBeVisible();

      expect(await horizontalOverflow(page)).toBe(0);
    });

    // It loads the same as without the filter. What moves later is because of who types in it.
    if (filter) return;

    test('nothing moves while it loads, with slow responses and images', async ({
      page,
      network,
    }) => {
      // Without a response of its own, each request goes on to its fixed one.
      network.use(
        http.get('*', async () => {
          await delay(300);
        }),
      );
      await open(page, view);
      await expect(page.getByText(content, { exact: true })).toBeVisible();
      await imagesOnScreen(page);
      // The far images are not requested until here, so they arrive in front of the user.
      await page.evaluate(() => {
        window.scrollTo(0, document.body.scrollHeight);
      });
      await imagesOnScreen(page);

      expect(await layoutShifts(page)).toEqual([]);
    });
  });
}

test('a podcast that is loading has no violations of WCAG 2.2 AA', async ({
  page,
  network,
}) => {
  network.use(
    http.get(podcastDetailRequest('788236947'), () => delay('infinite')),
  );
  await page.goto('/podcast/788236947');
  await expect(page.getByRole('progressbar')).toBeVisible();

  const { violations } = await new AxeBuilder({ page })
    .withTags(wcag22aa)
    .analyze();

  expect(violations).toEqual([]);
});

test('the measure of the layout shifts notices when something moves', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('listitem').first()).toBeVisible();

  await page.evaluate(() => {
    document.body.style.paddingBlockStart = '100px';
  });

  await expect.poll(() => layoutShifts(page)).not.toEqual([]);
});

test('the measure of the horizontal overflow notices an element 10 pixels wider than the page', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('listitem').first()).toBeVisible();

  // Less than the space of the scrollbar, always reserved on the desktop, which comparing the width of the page with that of the window would miss.
  await page.evaluate(() => {
    const wide = document.createElement('div');
    wide.style.width = `${String(document.documentElement.scrollWidth + 10)}px`;
    wide.style.height = '1px';
    document.body.append(wide);
  });

  expect(await horizontalOverflow(page)).toBe(10);
});

test('the keyboard reaches the links, shows the focus and navigates without reloading the document', async ({
  page,
}) => {
  await page.goto('/does/not/exist');
  let reloads = 0;
  page.on('domcontentloaded', () => (reloads += 1));

  await page.keyboard.press('Tab');
  const title = page.getByRole('link', { name: 'Podcaster' });
  await expect(title).toBeFocused();
  await expect(title).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Top music podcasts',
  );
  expect(reloads).toBe(0);
});

test('the content does not move sideways when the scrollbar appears', async ({
  page,
}) => {
  await page.goto('/');
  const title = page.getByRole('link', { name: 'Podcaster' });
  const before = await title.boundingBox();

  await page.evaluate(() => {
    document.body.style.minHeight = '300vh';
  });

  expect(await title.boundingBox()).toEqual(before);
});

test('the connection with the API opens before the JavaScript runs, and the request for a podcast uses it', async ({
  playwright,
  baseURL,
}) => {
  // In the place of the API, a server that only counts its connections.
  let connections = 0;
  const api = createServer(() => (connections += 1)).listen(0, '127.0.0.1');
  await once(api, 'listening');
  const { port } = api.address() as AddressInfo;
  // Chrome does not connect in advance in the incognito profiles of the other tests.
  const context = await playwright.chromium.launchPersistentContext('', {
    args: [
      `--host-resolver-rules=MAP ${new URL(apiUrl).hostname}:443 127.0.0.1:${String(port)}`,
    ],
  });
  const page = await context.newPage();
  // With the list already in the browser, the detail of the podcast is the only request.
  await page.addInitScript(() => {
    const list = { version: 1, requestedAt: Date.now(), data: [] };
    localStorage.setItem('podcaster:topPodcasts', JSON.stringify(list));
  });
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  let runScript!: () => void;
  const scriptHeld = new Promise<void>((resolve) => {
    runScript = resolve;
  });
  await page.route('**/*.js', async (route) => {
    await scriptHeld;
    await route.continue();
  });

  const requestsToTheApi = () =>
    requests.filter((url) => url.startsWith(`${apiUrl}/`));

  await page.goto(new URL('/podcast/788236947', baseURL).href, {
    waitUntil: 'commit',
  });
  await expect.poll(() => connections).toBe(1);
  expect(requestsToTheApi()).toEqual([]);

  runScript();
  await expect.poll(requestsToTheApi).toHaveLength(1);
  // Time for another connection, if the request could not use the open one.
  await page.waitForTimeout(500);
  expect(connections).toBe(1);

  await context.close();
  api.close();
});

test('production serves its JavaScript minified', async ({ page }) => {
  const scripts: string[] = [];
  page.on('response', async (response) => {
    if (response.request().resourceType() === 'script') {
      scripts.push(await response.text());
    }
  });

  await page.goto('/', { waitUntil: 'networkidle' });

  expect(scripts).not.toHaveLength(0);
  // Not minified, React alone takes more than 10,000 lines.
  expect(scripts.join().split('\n').length).toBeLessThan(100);
});

async function open(page: Page, { path, filter }: View) {
  await page.goto(path);
  if (filter) await page.getByRole('searchbox').fill(filter);
}

/** Waits until the images that are on the screen have loaded. */
async function imagesOnScreen(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.images]
          .filter((image) => {
            const { top, bottom } = image.getBoundingClientRect();
            return bottom > 0 && top < window.innerHeight;
          })
          .every(({ complete }) => complete),
      ),
    )
    .toBe(true);
}

/** The layout shifts since the page was opened, with how much each one moved. */
function layoutShifts(page: Page) {
  return page.evaluate(() => {
    const observer = new PerformanceObserver(() => undefined);
    observer.observe({ type: 'layout-shift', buffered: true });
    return observer.takeRecords().map((entry) => entry.toJSON() as unknown);
  });
}

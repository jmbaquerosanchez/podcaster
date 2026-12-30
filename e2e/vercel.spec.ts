import { http, HttpResponse } from 'msw';
import { apiUrl } from '../src/test/handlers';
import { expect, test } from './fixtures';
import { silence } from './silence';

test.describe('content security policy', () => {
  test.describe('what it blocks', () => {
    // Chrome writes each block to the console.
    test.use({ cleanConsole: false });

    test('an inline script does not run', async ({ page }) => {
      await page.goto('/');

      const ran = await page.evaluate(() => {
        const script = document.createElement('script');
        script.text = 'document.body.dataset.ran = "yes"';
        document.body.append(script);
        return document.body.dataset.ran;
      });

      expect(ran).toBeUndefined();
    });

    const blocked = [
      {
        name: 'a script from another site',
        tag: 'script',
        attributes: { src: 'https://example.com/script.js' },
        directive: 'script-src-elem',
      },
      {
        name: 'an inline style',
        tag: 'style',
        attributes: { textContent: 'body { color: red }' },
        directive: 'style-src-elem',
      },
      {
        name: 'a style sheet from another site',
        tag: 'link',
        attributes: { rel: 'stylesheet', href: 'https://example.com/a.css' },
        directive: 'style-src-elem',
      },
      {
        name: 'an image without HTTPS',
        tag: 'img',
        attributes: { src: 'http://example.com/cover.png' },
        directive: 'img-src',
      },
      {
        name: 'an audio without HTTPS',
        tag: 'audio',
        attributes: { src: 'http://example.com/episode.mp3' },
        directive: 'media-src',
      },
      {
        name: 'a page inside the app',
        tag: 'iframe',
        attributes: { src: 'https://example.com/' },
        directive: 'frame-src',
      },
      {
        name: 'a plugin',
        tag: 'object',
        attributes: { data: 'https://example.com/plugin' },
        directive: 'object-src',
      },
      {
        name: 'a form that sends its data',
        tag: 'form',
        attributes: { action: '/' },
        directive: 'form-action',
      },
      {
        name: 'a change of the base of the URLs',
        tag: 'base',
        attributes: { href: 'https://example.com/' },
        directive: 'base-uri',
      },
    ];

    for (const { name, tag, attributes, directive } of blocked) {
      test(name, async ({ page }) => {
        await page.goto('/');

        const violated = await page.evaluate(
          ([tag, attributes]) =>
            new Promise<string>((resolve) => {
              document.addEventListener('securitypolicyviolation', (event) => {
                resolve(event.effectiveDirective);
              });
              const element = document.createElement(tag);
              document.body.append(Object.assign(element, attributes));
              if (element instanceof HTMLFormElement) element.submit();
            }),
          [tag, attributes] as const,
        );

        expect(violated).toBe(directive);
      });
    }

    test('a request for data to another site', async ({ page }) => {
      await page.goto('/');

      // If the policy let it out, the network guard would fail the test.
      const request = page.evaluate(() => fetch('https://example.com/'));

      await expect(request).rejects.toThrow('Failed to fetch');
    });

    test('another site that embeds the app', async ({
      page,
      context,
      network,
      baseURL,
    }) => {
      const appUrl = new URL('/', baseURL).href;
      // Without it, Chrome already blocks a page on the internet that embeds one on localhost.
      await context.grantPermissions(['local-network-access']);
      network.use(
        http.get('https://example.com/', () =>
          HttpResponse.html(`<iframe src="${appUrl}"></iframe>`),
        ),
      );
      const failedRequest = page.waitForEvent('requestfailed');
      await page.goto('https://example.com/');

      const request = await failedRequest;
      expect(request.url()).toBe(appUrl);
      expect(request.failure()?.errorText).toBe('net::ERR_BLOCKED_BY_RESPONSE');
    });
  });

  test('requests for data reach the API', async ({ page, network }) => {
    const url = `${apiUrl}/data`;
    network.use(http.get(url, () => HttpResponse.json({ id: 42 })));
    await page.goto('/');

    const body = await page.evaluate(
      async (url) => (await fetch(url)).json() as Promise<unknown>,
      url,
    );

    expect(body).toEqual({ id: 42 });
  });

  test('images load from any site with HTTPS', async ({ page, network }) => {
    const url = 'https://example.com/image.svg';
    const image =
      '<svg xmlns="http://www.w3.org/2000/svg" width="42" height="42"/>';
    network.use(
      http.get(url, () =>
        HttpResponse.text(image, {
          headers: { 'Content-Type': 'image/svg+xml' },
        }),
      ),
    );
    await page.goto('/');

    const width = await page.evaluate(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image.naturalWidth;
    }, url);

    expect(width).toBe(42);
  });

  test('audio loads from any site with HTTPS', async ({ page, network }) => {
    const url = 'https://example.com/episode.wav';
    network.use(
      http.get(url, () =>
        HttpResponse.arrayBuffer(silence(1), {
          headers: { 'Content-Type': 'audio/wav' },
        }),
      ),
    );
    await page.goto('/');

    const seconds = await page.evaluate(async (url) => {
      const audio = new Audio(url);
      await new Promise((resolve, reject) => {
        audio.onloadedmetadata = resolve;
        audio.onerror = reject;
      });
      return audio.duration;
    }, url);

    expect(seconds).toBe(1);
  });
});

test.describe('the headers that complement the content security policy', () => {
  // The browser does not guess the type of a file, does not tell other sites where the user comes
  // from, keeps apart the windows that open the app and denies the features that the app does not use.
  const headers = {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'cross-origin-opener-policy': 'same-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  };

  for (const path of ['/', '/podcast/788236947', '/favicon.svg']) {
    test(`${path} carries them`, async ({ request }) => {
      const response = await request.get(path);

      expect(response.headers()).toMatchObject(headers);
    });
  }

  test('an image from another site does not learn where the user comes from', async ({
    page,
    network,
  }) => {
    const url = 'https://example.com/image.svg';
    network.use(
      http.get(url, () =>
        HttpResponse.text('<svg xmlns="http://www.w3.org/2000/svg"/>', {
          headers: { 'Content-Type': 'image/svg+xml' },
        }),
      ),
    );
    await page.goto('/');

    const [request] = await Promise.all([
      page.waitForRequest(url),
      page.evaluate((url) => {
        new Image().src = url;
      }, url),
    ]);

    expect(await request.headerValue('referer')).toBeNull();
  });
});

test('a missing asset is an error that nobody keeps, not the main page', async ({
  request,
}) => {
  const response = await request.get('/assets/missing.js');

  expect(response.status()).toBe(404);
  expect(response.headers()['cache-control']).toBe('no-store');
});

test('the browser keeps the files with a hash in their name for a year', async ({
  page,
}) => {
  const [script, styles] = await Promise.all([
    page.waitForResponse(/\.js$/),
    page.waitForResponse(/\.css$/),
    page.goto('/'),
  ]);

  for (const file of [script, styles]) {
    expect(file.headers()['cache-control']).toBe(
      'public, max-age=31536000, immutable',
    );
  }
});

for (const path of [
  '/',
  '/podcast/788236947',
  '/podcast/788236947/episode/1000805166323',
]) {
  test(`the CDN can keep ${path}, because every visit gets the same page`, async ({
    request,
  }) => {
    const first = await request.get(path);
    const second = await request.get(path);

    expect(first.headers()['cache-control']).toContain('s-maxage=3600');
    expect(first.headers()).not.toHaveProperty('set-cookie');
    expect(await second.text()).toBe(await first.text());
    expect(second.headers()['content-security-policy']).toBe(
      first.headers()['content-security-policy'],
    );
  });
}

for (const path of ['/', '/favicon.svg']) {
  test(`the browser does not keep ${path}, which has no hash`, async ({
    request,
  }) => {
    const response = await request.get(path);

    expect(response.ok()).toBe(true);
    expect(response.headers()['cache-control'] ?? '').not.toMatch(
      /immutable|max-age=[1-9]/,
    );
  });
}

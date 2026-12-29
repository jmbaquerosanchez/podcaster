import { renderToReadableStream } from 'react-dom/server';
import { ServerRouter, type EntryContext } from 'react-router';

/** Renders a page, with a content security policy that only lets run its own scripts. */
export default async function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  context: EntryContext,
) {
  // It marks the scripts that React Router writes. One that came in the data would not have it.
  const nonce = crypto.randomUUID();
  const stream = await renderToReadableStream(
    <ServerRouter context={context} url={request.url} nonce={nonce} />,
    { nonce },
  );
  // Whole, because the headers go first and the policy depends on all the scripts.
  await stream.allReady;
  const html = await new Response(stream).text();

  headers.set('Content-Type', 'text/html; charset=utf-8');
  // The development server writes scripts and styles of its own.
  if (import.meta.env.PROD) {
    headers.set(
      'Content-Security-Policy',
      contentSecurityPolicy(await scriptHashes(html, nonce)),
    );
  }

  // A nonce is only safe if it changes in each visit, and the CDN gives the same page to everyone.
  return new Response(html.replaceAll(` nonce="${nonce}"`, ''), {
    status,
    headers,
  });
}

function scriptHashes(html: string, nonce: string) {
  const scripts = html.matchAll(
    new RegExp(`<script nonce="${nonce}"[^>]*>([\\s\\S]*?)</script>`, 'g'),
  );
  return Promise.all(
    [...scripts].map(async ([, code]) => {
      const bytes = new TextEncoder().encode(code);
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      return `'sha256-${btoa(String.fromCharCode(...new Uint8Array(hash)))}'`;
    }),
  );
}

function contentSecurityPolicy(scripts: string[]) {
  return [
    "default-src 'none'",
    ["script-src 'self'", ...scripts].join(' '),
    "style-src 'self'",
    "connect-src 'self' https://itunes.apple.com",
    "img-src 'self' https:",
    "media-src 'self' https:",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}

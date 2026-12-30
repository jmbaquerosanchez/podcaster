import { expect, test } from 'vitest';
import { cleanHtml } from './cleanHtml.server';

// What each description becomes on the screen is in the tests of EpisodeView.

test.for([
  ['an "&" and a "<" that are not of a tag', 'Q&A <3', 'Q&amp;A &lt;3'],
  ['an address, which is not taken for a tag', 'Tom <tom@example.com>', 'Tom '],
  ['tags that were not closed', '<p>One<p>Two', '<p>One</p><p>Two</p>'],
  [
    'tags that were closed in the wrong order',
    '<div><b>Bold</div></section>End',
    '<div><b>Bold</b></div>End',
  ],
] as const)('gives well written HTML for %s', ([, text, html]) => {
  expect(cleanHtml(text)).toBe(html);
});

test('keeps the links of e-mail and phone, and not the ones that run code', () => {
  const links = ['mailto:a@example.com', 'tel:123', 'JavaScript:alert(1)']
    .map((href) => `<a href="${href}">Link</a>`)
    .join('');

  expect(cleanHtml(links).match(/href="[^"]*"/g)).toEqual([
    'href="mailto:a@example.com"',
    'href="tel:123"',
  ]);
});

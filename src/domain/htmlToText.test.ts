import { expect, test } from 'vitest';
import { htmlToText } from './htmlToText';

test.for([
  [
    'the tags are left out',
    'Hello, <a href="https://a.com">you</a>',
    'Hello,  you ',
  ],
  ['two paragraphs are not joined', '<p>One.</p><p>Two.</p>', ' One.  Two. '],
  [
    'what is written with a code is read',
    'Rock &amp; roll &lt;3',
    'Rock & roll <3',
  ],
  [
    'a code that is part of the text stays',
    '&amp;lt; is a code',
    '&lt; is a code',
  ],
] as const)('%s', ([, html, text]) => {
  expect(htmlToText(html)).toBe(text);
});

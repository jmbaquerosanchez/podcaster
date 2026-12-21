import { expect, test } from 'vitest';
import { isPodcastId } from './isPodcastId';

test.for(['788236947', '1', '9'.repeat(18)])('%s can be a podcast', (text) => {
  expect(isPodcastId(text)).toBe(true);
});

test.for(['', 'abc', '788236947a', '-1', '1.5', '1e3', ' 1', '9'.repeat(19)])(
  '"%s" cannot be a podcast',
  (text) => {
    expect(isPodcastId(text)).toBe(false);
  },
);

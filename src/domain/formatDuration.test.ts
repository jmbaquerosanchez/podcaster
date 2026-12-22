import { expect, test } from 'vitest';
import { formatDuration } from './formatDuration';

test.for([
  ['14:00', 840_000],
  ['0:09', 9_000],
  ['9:05', 545_000],
  ['59:59', 3_599_000],
  ['1:00:00', 3_600_000],
  ['1:02:03', 3_723_000],
  ['12:00:07', 43_207_000],
] as const)('a duration is written as %s', ([text, milliseconds]) => {
  expect(formatDuration(milliseconds)).toBe(text);
});

test('a second that is not complete does not count', () => {
  expect(formatDuration(59_999)).toBe('0:59');
});

test('without a duration, there is a hyphen', () => {
  expect(formatDuration(undefined)).toBe('-');
});

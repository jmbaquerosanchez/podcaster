import { expect, test, vi } from 'vitest';
import { formatDate } from './formatDate';

test.for([
  ['18/2/2016', '2016-02-18T12:00:00Z'],
  ['1/3/2016', '2016-03-01T12:00:00Z'],
  ['17/12/2015', '2015-12-17T12:00:00Z'],
] as const)('a date is written as %s', ([text, date]) => {
  expect(formatDate(date)).toBe(text);
});

test.for([
  ['America/Los_Angeles', '31/12/2025'],
  ['Asia/Tokyo', '1/1/2026'],
] as const)('in %s, the same moment is on %s', ([timeZone, text]) => {
  vi.stubEnv('TZ', timeZone);

  expect(formatDate('2026-01-01T07:00:00Z')).toBe(text);
});

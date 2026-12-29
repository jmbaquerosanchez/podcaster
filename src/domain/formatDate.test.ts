import { describe, expect, test, vi } from 'vitest';
import { formatDate } from './formatDate';

test.for([
  ['18/2/2016', '2016-02-18T12:00:00Z'],
  ['1/3/2016', '2016-03-01T12:00:00Z'],
  ['17/12/2015', '2015-12-17T12:00:00Z'],
] as const)('a date is written as %s', ([text, date]) => {
  expect(formatDate(date)).toBe(text);
});

// The server is in another time zone than the user, and its page is the same for everyone.
describe.for(['America/Los_Angeles', 'UTC', 'Asia/Tokyo'])(
  'in %s, the day is still the one in Madrid',
  (timeZone) => {
    test.for([
      ['a second before midnight', '31/12/2026', '2026-12-31T22:59:59Z'],
      ['at midnight', '1/1/2027', '2026-12-31T23:00:00Z'],
      ['at midnight in summer', '1/7/2026', '2026-06-30T22:00:00Z'],
    ] as const)('%s', ([, text, date]) => {
      vi.stubEnv('TZ', timeZone);

      expect(formatDate(date)).toBe(text);
    });
  },
);

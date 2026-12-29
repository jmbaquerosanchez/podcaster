import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// What the tests of the simulated browser need, apart from the guards.

// jsdom has no ResizeObserver. Without layout there is nothing to measure, so it never answers.
globalThis.ResizeObserver = class implements ResizeObserver {
  observe() {
    // Nothing changes size.
  }
  unobserve() {
    // Nothing is observed.
  }
  disconnect() {
    // Nothing is observed.
  }
};

beforeEach(() => {
  // Each test is a first visit, today, even if the previous one saved data or changed the date.
  localStorage.clear();
  vi.useRealTimers();
});

afterEach(cleanup);

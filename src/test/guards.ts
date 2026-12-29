import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';
import { server } from './server';

/*
 * Both guards check after the test instead of throwing inside it, because the app catches the
 * errors of its requests and the test would pass.
 */
const unansweredRequests: string[] = [];
const consoleMessages: unknown[][] = [];

server.events.on('request:unhandled', ({ request }) => {
  unansweredRequests.push(`${request.method} ${request.url}`);
});

beforeAll(() => {
  server.listen({
    // The "error" strategy of MSW lets images and other assets out to the network.
    onUnhandledFrame() {
      throw new Error('This request has no fixed response');
    },
  });
});

beforeEach(() => {
  // A test that expects a message replaces the spy: vi.spyOn(console, 'error').mockReturnValue().
  for (const method of ['debug', 'info', 'log', 'warn', 'error'] as const) {
    vi.spyOn(console, method).mockImplementation((...message: unknown[]) => {
      consoleMessages.push([method, ...message]);
    });
  }
});

afterEach(() => {
  // Removes the responses that the test added for itself.
  server.resetHandlers();

  const requests = unansweredRequests.splice(0);
  const messages = consoleMessages.splice(0);

  // The network guard.
  expect(requests, 'requests without a fixed response').toEqual([]);
  // The console guard.
  expect(messages, 'messages in the console').toEqual([]);
});

afterAll(() => {
  server.close();
});

/**
 * What is worth knowing about the app while people use it. This is the only place that decides
 * where it goes: a monitoring service like Sentry is plugged in here, and the rest of the app does
 * not change. Meanwhile it goes to the console, which Vercel keeps in its logs with the trace, and
 * where the tests fail on a message they do not expect.
 */

/** Something went wrong: an error that the app has caught and gets over. */
export function reportError(error: unknown) {
  console.error(error);
}

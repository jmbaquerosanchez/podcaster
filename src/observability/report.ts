/**
 * What is worth knowing about the app while people use it. This is the only place that decides
 * where it goes: a monitoring service like Sentry is plugged in here, and the rest of the app does
 * not change. Meanwhile it goes to the console, where the browser adds the trace and where the
 * tests fail on a message they do not expect.
 */

type Context = Record<string, unknown>;

/** Something went wrong: an error that the app has caught and gets over. */
export function reportError(error: unknown, context?: Context) {
  console.error(error, ...(context ? [context] : []));
}

/** Not an error, but worth knowing: the app went on with a plan B. */
export function reportWarning(message: string, context?: Context) {
  console.warn(message, ...(context ? [context] : []));
}

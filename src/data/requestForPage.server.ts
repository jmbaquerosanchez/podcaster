import { reportError } from '../observability/report';

/** The data can only be read when they have arrived. */
type Result<T> = { status: 'success'; data: T } | { status: 'error' };

/**
 * How long the server waits for Apple, in milliseconds. Without a limit, if Apple did not answer,
 * the page would wait until Vercel stopped the function.
 */
const longestWait = 5000;

/**
 * The data that a page of the server needs, or that they have failed, with the error already
 * logged. `visit` is the signal of the request for the page.
 */
export async function requestForPage<T>(
  request: (signal: AbortSignal) => Promise<T>,
  visit: AbortSignal,
): Promise<Result<T>> {
  try {
    const signal = AbortSignal.any([visit, AbortSignal.timeout(longestWait)]);
    return { status: 'success', data: await request(signal) };
  } catch (error) {
    // Whoever asked for the page may have left without waiting for it.
    if (!visit.aborted) reportError(error);
    return { status: 'error' };
  }
}

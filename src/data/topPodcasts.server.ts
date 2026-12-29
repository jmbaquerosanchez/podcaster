import type { TopPodcasts } from '../domain/podcast';
import { reportError } from '../observability/report';
import { fetchTopPodcasts } from './apple/topPodcasts';

/** The list, for a page that the server renders. Without it, the error is already logged. */
export async function loadTopPodcasts(
  signal: AbortSignal,
): Promise<TopPodcasts | undefined> {
  try {
    return await fetchTopPodcasts(signal);
  } catch (error) {
    // Whoever asked for the page may have left without waiting for it.
    if (!signal.aborted) reportError(error);
    return undefined;
  }
}

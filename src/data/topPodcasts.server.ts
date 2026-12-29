import type { TopPodcasts } from '../domain/podcast';
import { fetchTopPodcasts } from './apple/topPodcasts';
import { requestForPage } from './requestForPage.server';

/** The list, for a page that the server renders. Without it, the error is already logged. */
export async function loadTopPodcasts(
  visit: AbortSignal,
): Promise<TopPodcasts | undefined> {
  const result = await requestForPage(fetchTopPodcasts, visit);
  return result.status === 'success' ? result.data : undefined;
}

import { isPodcastId } from '../domain/isPodcastId';
import type { PodcastDetail } from '../domain/podcast';
import { fetchPodcastDetail } from './apple/podcastDetail';
import { requestForPage } from './requestForPage.server';
import { loadTopPodcasts } from './topPodcasts.server';

type LoadedPodcastDetail =
  | {
      status: 'success';
      data: PodcastDetail;
      /** Whether the list has failed, so it is not known if the podcast has a description. */
      listFailed: boolean;
    }
  | { status: 'notFound' }
  | { status: 'error' };

/**
 * The detail of a podcast, for a page that the server renders, with its description, which Apple
 * only gives in the list. If only the list fails, or does not have the podcast, it goes without it.
 */
export async function loadPodcastDetail(
  id: string,
  visit: AbortSignal,
): Promise<LoadedPodcastDetail> {
  if (!isPodcastId(id)) return { status: 'notFound' };

  const [result, list] = await Promise.all([
    requestForPage((signal) => fetchPodcastDetail(id, signal), visit),
    loadTopPodcasts(visit),
  ]);
  if (result.status === 'error') return result;
  if (!result.data) return { status: 'notFound' };

  const { podcast, ...episodes } = result.data;
  const description = list?.find(
    (listed) => listed.id === podcast.id,
  )?.description;
  return {
    status: 'success',
    data: {
      podcast: { ...podcast, ...(description && { description }) },
      ...episodes,
    },
    listFailed: !list,
  };
}

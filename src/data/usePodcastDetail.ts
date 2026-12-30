import type { Podcast, PodcastDetail } from '../domain/podcast';
import {
  cachedPodcastDetail,
  fetchAndSavePodcastDetail,
} from './apple/cachedPodcastDetail';
import type { Result } from './result';
import { useCachedRequest } from './cache/useCachedRequest';
import { useTopPodcasts } from './useTopPodcasts';

/** The detail of a podcast with its description. */
export function usePodcastDetail(podcastId: string) {
  return useFromPodcastDetail(podcastId, (detail) => detail);
}

/**
 * What `pick` takes from the detail of a podcast, with the description of its podcast, which Apple
 * only gives in the list. It waits for both, so that the description does not arrive later and
 * push what is already on the screen. If the podcast does not exist or `pick` finds nothing, it is
 * not found, and that is known without the list: there is no description to wait for.
 */
export function useFromPodcastDetail<T extends { podcast: Podcast }>(
  podcastId: string,
  pick: (detail: PodcastDetail) => T | undefined,
): Result<T> | { status: 'notFound' } {
  const topPodcasts = useTopPodcasts();
  const result = useCachedRequest(
    () => cachedPodcastDetail(podcastId),
    (signal) => fetchAndSavePodcastDetail(podcastId, signal),
  );

  if (result.status !== 'success') return result;
  const picked = result.data && pick(result.data);
  if (!picked) return { status: 'notFound' };
  if (topPodcasts.status === 'loading') return topPodcasts;

  // If the list has failed or does not have the podcast, it goes without its description.
  const listed =
    topPodcasts.status === 'success'
      ? topPodcasts.data.find(({ id }) => id === picked.podcast.id)
      : undefined;
  return {
    status: 'success',
    data: listed?.description
      ? {
          ...picked,
          podcast: { ...picked.podcast, description: listed.description },
        }
      : picked,
  };
}

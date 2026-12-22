import type { PodcastDetail } from '../domain/podcast';
import { cachedPodcastDetail, fetchPodcastDetail } from './podcastDetail';
import type { Result } from './result';
import { useCachedRequest } from './useCachedRequest';
import { useTopPodcasts } from './useTopPodcasts';

/**
 * The detail of a podcast with its description, which Apple only gives in the list. It waits for
 * both, so that the description does not arrive later and push what is already on the screen.
 */
export function usePodcastDetail(
  podcastId: string,
): Result<PodcastDetail> | { status: 'notFound' } {
  const topPodcasts = useTopPodcasts();
  const result = useCachedRequest(
    () => cachedPodcastDetail(podcastId),
    (signal) => fetchPodcastDetail(podcastId, signal),
  );

  if (result.status !== 'success') return result;
  if (!result.data) return { status: 'notFound' };
  if (topPodcasts.status === 'loading') return topPodcasts;

  const detail = result.data;
  // If the list has failed or does not have the podcast, the detail goes without its description.
  const listed =
    topPodcasts.status === 'success'
      ? topPodcasts.data.find(({ id }) => id === detail.podcast.id)
      : undefined;
  return {
    status: 'success',
    data: listed?.description
      ? {
          ...detail,
          podcast: { ...detail.podcast, description: listed.description },
        }
      : detail,
  };
}

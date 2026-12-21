import { cachedTopPodcasts, fetchTopPodcasts } from './topPodcasts';
import { useCachedRequest } from './useCachedRequest';

/** The list, from the cache if it is there when the view opens. Otherwise, from Apple. */
export function useTopPodcasts() {
  return useCachedRequest(cachedTopPodcasts, fetchTopPodcasts);
}

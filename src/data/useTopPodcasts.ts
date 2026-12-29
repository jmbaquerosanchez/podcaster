import {
  cachedTopPodcasts,
  fetchAndSaveTopPodcasts,
} from './apple/cachedTopPodcasts';
import { useCachedRequest } from './cache/useCachedRequest';

/** The list, from the cache if it is there when the view opens. Otherwise, from Apple. */
export function useTopPodcasts() {
  return useCachedRequest(cachedTopPodcasts, fetchAndSaveTopPodcasts);
}

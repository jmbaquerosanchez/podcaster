import * as v from 'valibot';
import type { TopPodcasts } from '../../domain/podcast';
import { readFromCache, saveToCache } from '../cache/cache';
import { SavedPodcastSchema } from './savedPodcast';
import { fetchTopPodcasts } from './topPodcasts';

const cacheKey = 'topPodcasts';

const TopPodcastsSchema: v.GenericSchema<unknown, TopPodcasts> =
  v.array(SavedPodcastSchema);

export function cachedTopPodcasts() {
  return readFromCache(cacheKey, TopPodcastsSchema);
}

/** Asks Apple for the list and saves it in the cache. Only the browser has one. */
export async function fetchAndSaveTopPodcasts(
  signal: AbortSignal,
): Promise<TopPodcasts> {
  const requestedAt = Date.now();
  const podcasts = await fetchTopPodcasts(signal);
  saveToCache(cacheKey, podcasts, requestedAt);
  return podcasts;
}

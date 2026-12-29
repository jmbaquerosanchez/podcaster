import * as v from 'valibot';
import type { PodcastDetail } from '../../domain/podcast';
import { readFromCache, saveToCache } from '../cache/cache';
import { fetchPodcastDetail } from './podcastDetail';
import { SavedPodcastSchema } from './savedPodcast';

const SavedDetailSchema: v.GenericSchema<unknown, PodcastDetail> = v.object({
  podcast: SavedPodcastSchema,
  totalEpisodes: v.number(),
  episodes: v.array(
    v.object({
      id: v.string(),
      title: v.string(),
      description: v.exactOptional(v.string()),
      publishedAt: v.string(),
      duration: v.exactOptional(v.number()),
      audioUrl: v.string(),
    }),
  ),
});

export function cachedPodcastDetail(id: string) {
  return readFromCache(cacheKey(id), SavedDetailSchema);
}

/** Asks Apple for the detail of a podcast and saves it in the cache. Only the browser has one. */
export async function fetchAndSavePodcastDetail(
  id: string,
  signal: AbortSignal,
): Promise<PodcastDetail | undefined> {
  const requestedAt = Date.now();
  const detail = await fetchPodcastDetail(id, signal);
  if (detail) saveToCache(cacheKey(id), detail, requestedAt);
  return detail;
}

function cacheKey(id: string) {
  return `podcastDetail:${id}`;
}

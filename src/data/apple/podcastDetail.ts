import * as v from 'valibot';
import type { Episode, Podcast, PodcastDetail } from '../../domain/podcast';
import { fetchApi, validate, validItems } from './api';
import { readFromCache, saveToCache } from '../cache/cache';
import { lightImageUrl } from './lightImageUrl';
import { SavedPodcastSchema } from '../cache/savedPodcast';

const TextSchema = v.pipe(v.string(), v.nonEmpty());
const UrlSchema = v.pipe(v.string(), v.url());

const PodcastSchema = v.object({
  collectionId: v.number(),
  collectionName: TextSchema,
  artistName: TextSchema,
  artworkUrl600: UrlSchema,
  trackCount: v.number(),
});

const EpisodeSchema = v.object({
  trackId: v.number(),
  trackName: TextSchema,
  releaseDate: v.pipe(v.string(), v.isoTimestamp()),
  episodeUrl: UrlSchema,
  // The optional fields: if one is wrong, the episode is kept without it.
  description: v.fallback(v.optional(TextSchema), undefined),
  trackTimeMillis: v.fallback(
    v.optional(v.pipe(v.number(), v.minValue(1))),
    undefined,
  ),
});

const ResponseSchema = v.object({
  results: v.array(v.looseObject({ kind: v.optional(v.unknown()) })),
});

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

/**
 * Asks Apple for the detail of a podcast and saves it in the cache. Without one, the podcast does
 * not exist. The episodes that are not valid are logged and left out.
 */
export async function fetchPodcastDetail(
  id: string,
  signal: AbortSignal,
): Promise<PodcastDetail | undefined> {
  const requestedAt = Date.now();
  const response = await fetchApi(
    `/lookup?id=${id}&media=podcast&entity=podcastEpisode&limit=20`,
    signal,
  );
  const { results } = validate(
    ResponseSchema,
    response,
    `The detail of podcast ${id}`,
  );
  // Apple also finds what is not a podcast, like an album or an app.
  const found = results.find(({ kind }) => kind === 'podcast');
  if (!found) return undefined;

  const podcast = validate(PodcastSchema, found, `Podcast ${id}`);
  const episodes = validItems(
    EpisodeSchema,
    results.filter(({ kind }) => kind === 'podcast-episode'),
    (position) => `Episode ${String(position)} of podcast ${id}`,
  );
  const detail = {
    podcast: toPodcast(podcast),
    totalEpisodes: podcast.trackCount,
    episodes: episodes.map(toEpisode),
  };
  saveToCache(cacheKey(id), detail, requestedAt);
  return detail;
}

function cacheKey(id: string) {
  return `podcastDetail:${id}`;
}

function toPodcast(result: v.InferOutput<typeof PodcastSchema>): Podcast {
  return {
    id: String(result.collectionId),
    title: result.collectionName,
    author: result.artistName,
    imageUrl: lightImageUrl(result.artworkUrl600),
  };
}

function toEpisode(result: v.InferOutput<typeof EpisodeSchema>): Episode {
  return {
    id: String(result.trackId),
    title: result.trackName,
    publishedAt: result.releaseDate,
    // The app is served with HTTPS, and there an audio without it would be blocked.
    audioUrl: result.episodeUrl.replace(/^http:/i, 'https:'),
    ...(result.description && { description: result.description }),
    ...(result.trackTimeMillis && { duration: result.trackTimeMillis }),
  };
}

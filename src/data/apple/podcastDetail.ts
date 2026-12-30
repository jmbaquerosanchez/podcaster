import * as v from 'valibot';
import type { Episode, Podcast, PodcastDetail } from '../../domain/podcast';
import { fetchApi, validate, validItems } from './api';
import { cleanHtml } from './cleanHtml.server';
import { lightImageUrl } from './lightImageUrl';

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

/**
 * Asks Apple for the detail of a podcast. Without one, the podcast does not exist. The episodes that
 * are not valid are logged and left out.
 */
export async function fetchPodcastDetail(
  id: string,
  signal: AbortSignal,
): Promise<PodcastDetail | undefined> {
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
  return {
    podcast: toPodcast(podcast),
    shareImageUrl: podcast.artworkUrl600,
    totalEpisodes: podcast.trackCount,
    episodes: episodes.map(toEpisode),
  };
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
  const description = cleanHtml(result.description ?? '');
  return {
    id: String(result.trackId),
    title: result.trackName,
    publishedAt: result.releaseDate,
    // The app is served with HTTPS, and there an audio without it would be blocked.
    audioUrl: result.episodeUrl.replace(/^http:/i, 'https:'),
    ...(description && { description }),
    ...(result.trackTimeMillis && { duration: result.trackTimeMillis }),
  };
}

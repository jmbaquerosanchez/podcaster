import * as v from 'valibot';
import { listLength, type Podcast, type TopPodcasts } from '../domain/podcast';
import { askApi, validate, validItems } from './api';
import { readFromCache, saveToCache } from './cache';
import { lightImageUrl } from './lightImageUrl';

const LabelSchema = v.object({ label: v.pipe(v.string(), v.nonEmpty()) });

const EntrySchema = v.object({
  id: v.object({
    attributes: v.object({ 'im:id': v.pipe(v.string(), v.digits()) }),
  }),
  'im:name': LabelSchema,
  'im:artist': LabelSchema,
  'im:image': v.pipe(
    v.array(
      v.object({
        label: v.pipe(v.string(), v.url()),
        attributes: v.object({ height: v.pipe(v.string(), v.toNumber()) }),
      }),
    ),
    v.nonEmpty(),
  ),
  // The only optional field: if it is wrong, the podcast is kept without it.
  summary: v.fallback(v.optional(LabelSchema), undefined),
});

const ResponseSchema = v.object({
  feed: v.object({ entry: v.array(v.unknown()) }),
});

const cacheKey = 'topPodcasts';

const TopPodcastsSchema: v.GenericSchema<unknown, TopPodcasts> = v.array(
  v.object({
    id: v.string(),
    title: v.string(),
    author: v.string(),
    imageUrl: v.string(),
    description: v.exactOptional(v.string()),
  }),
);

export function cachedTopPodcasts() {
  return readFromCache(cacheKey, TopPodcastsSchema);
}

/**
 * Asks Apple for the list and saves it in the cache. The podcasts that are not valid are logged and
 * left out.
 */
export async function fetchTopPodcasts(
  signal: AbortSignal,
): Promise<TopPodcasts> {
  const requestedAt = Date.now();
  const response = await askApi(
    `/us/rss/toppodcasts/limit=${String(listLength)}/genre=1310/json`,
    signal,
  );
  const { feed } = validate(ResponseSchema, response, 'The list');

  const podcasts = validItems(
    EntrySchema,
    feed.entry,
    (position) => `Podcast ${String(position)} of the list`,
  ).map(toPodcast);
  if (podcasts.length === 0) {
    throw new Error('None of the podcasts of the list is valid');
  }
  saveToCache(cacheKey, podcasts, requestedAt);
  return podcasts;
}

function toPodcast(entry: v.InferOutput<typeof EntrySchema>): Podcast {
  const largestImage = entry['im:image'].reduce((largest, image) =>
    image.attributes.height > largest.attributes.height ? image : largest,
  );
  return {
    id: entry.id.attributes['im:id'],
    title: entry['im:name'].label,
    author: entry['im:artist'].label,
    imageUrl: lightImageUrl(largestImage.label),
    ...(entry.summary && { description: entry.summary.label }),
  };
}

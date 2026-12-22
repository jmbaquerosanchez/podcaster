import * as v from 'valibot';
import type { Podcast } from '../domain/podcast';

/** A podcast as it is in the cache, both in the list and in its detail. */
export const SavedPodcastSchema: v.GenericSchema<unknown, Podcast> = v.object({
  id: v.string(),
  title: v.string(),
  author: v.string(),
  imageUrl: v.string(),
  fallbackImageUrl: v.exactOptional(v.string()),
  description: v.exactOptional(v.string()),
});

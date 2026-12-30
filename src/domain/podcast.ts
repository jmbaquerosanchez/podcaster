export interface Podcast {
  id: string;
  title: string;
  author: string;
  imageUrl: string;
  description?: string;
}

/** The most popular music podcasts according to Apple, in order. */
export type TopPodcasts = Podcast[];

export interface Episode {
  id: string;
  title: string;
  /** In HTML that is safe to put in the page. Without any tag, its line breaks are its own. */
  description?: string;
  /** In ISO 8601. */
  publishedAt: string;
  /** In milliseconds. */
  duration?: number;
  audioUrl: string;
}

/** A podcast with its latest episodes, the newest first. It may have more of them in total. */
export interface PodcastDetail {
  podcast: Podcast;
  /** Its cover in JPEG, since some app that previews a link may not read WebP. */
  shareImageUrl: string;
  totalEpisodes: number;
  episodes: Episode[];
}

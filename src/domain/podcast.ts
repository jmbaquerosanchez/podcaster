/** How many podcasts the list has. */
export const listLength = 100;

export interface Podcast {
  id: string;
  title: string;
  author: string;
  imageUrl: string;
  /** The one Apple links to, in case `imageUrl` does not load. Only when they are different. */
  fallbackImageUrl?: string;
  description?: string;
}

/** The most popular music podcasts according to Apple, in order. */
export type TopPodcasts = Podcast[];

export interface Episode {
  id: string;
  title: string;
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
  totalEpisodes: number;
  episodes: Episode[];
}

/** How many podcasts the list has. */
export const listLength = 100;

export interface Podcast {
  id: string;
  title: string;
  author: string;
  imageUrl: string;
  description?: string;
}

/** The most popular music podcasts according to Apple, in order. */
export type TopPodcasts = Podcast[];

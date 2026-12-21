import type { Podcast } from './podcast';

/** The podcasts whose title or author contains the text, whatever its case and its accents. */
export function filterPodcasts(podcasts: Podcast[], text: string) {
  const wanted = normalize(text.trim());
  return podcasts.filter(
    ({ title, author }) =>
      normalize(title).includes(wanted) || normalize(author).includes(wanted),
  );
}

function normalize(text: string) {
  // NFD takes each accent apart from its letter, so that it can be removed.
  return text
    .normalize('NFD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase();
}

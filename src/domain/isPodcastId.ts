/**
 * Whether a text has the shape of the identifier of a podcast, which is a number. Apple answers
 * with an error to the rest, and also to a number that does not fit in 64 bits.
 */
export function isPodcastId(text: string) {
  return /^\d{1,18}$/.test(text);
}

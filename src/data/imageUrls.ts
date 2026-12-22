import type { Podcast } from '../domain/podcast';
import { reportWarning } from '../observability/report';

/**
 * The same image in WebP at 340 pixels, which weighs less than the one Apple links to and looks
 * sharp on high density screens, with the one Apple links to in case it does not load. Apple does
 * not document these URLs, so one with another shape is left as it is, and reported: the images
 * would weigh more until it is looked at.
 */
export function imageUrls(
  url: string,
): Pick<Podcast, 'imageUrl' | 'fallbackImageUrl'> {
  const light = url.replace(/\/\d+x\d+bb\.\w+$/, '/340x340bb.webp');
  if (light === url) {
    reportWarning('An image of Apple does not have the expected URL', { url });
    return { imageUrl: url };
  }
  return { imageUrl: light, fallbackImageUrl: url };
}

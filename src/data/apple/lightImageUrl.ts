/**
 * The same image in WebP at 340 pixels, which weighs less than the one Apple links to and looks
 * sharp on high density screens. Apple does not document these URLs, so one with another shape is
 * left as it is.
 */
export function lightImageUrl(url: string) {
  return url.replace(/\/\d+x\d+bb\.\w+$/, '/340x340bb.webp');
}

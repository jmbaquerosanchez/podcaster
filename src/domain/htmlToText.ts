/** Only the text of an HTML that is already clean, like the description of an episode. */
export function htmlToText(html: string) {
  return (
    html
      // A space, so that the end of a paragraph and the start of the next one are not joined.
      .replace(/<[^>]*>/g, ' ')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      // The last one, or "&amp;lt;" would end up as "<".
      .replaceAll('&amp;', '&')
  );
}

import sanitizeHtml from 'sanitize-html';

/**
 * The tags of a text. Any other, like a heading, a form or a style, could change the structure of
 * the view or fail WCAG, and the content security policy would block a style with an error in the
 * console. Of the others, only their text is kept.
 */
const allowedTags = [
  'a',
  'b',
  'strong',
  'i',
  'em',
  'p',
  'div',
  'br',
  'ul',
  'ol',
  'li',
  'img',
];

/**
 * The text of a third party, which may come in HTML, as HTML that is safe to put in the page. In
 * the server, so that the browser does not download the library.
 */
export function cleanHtml(text: string) {
  return sanitizeHtml(text, {
    allowedTags,
    // Inline styles are left out: they could break the contrast.
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt'] },
    transformTags: {
      // The app never leaves its document, and the other tab cannot reach it through window.opener.
      a: (tagName, { href }) => ({
        tagName,
        attribs: {
          ...(href !== undefined && { href }),
          target: '_blank',
          rel: 'noopener',
        },
      }),
      // Without an alternative text, a screen reader would read the name of the file.
      img: (tagName, attribs) => ({
        tagName,
        attribs: { alt: '', ...attribs },
      }),
    },
  });
}

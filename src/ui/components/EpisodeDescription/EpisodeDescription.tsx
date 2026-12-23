import DOMPurify from 'dompurify';
import styles from './EpisodeDescription.module.css';

interface EpisodeDescriptionProps {
  description: string;
}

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
// Inline styles are left out: they could break the contrast.
const allowedAttributes = ['href', 'src', 'alt'];

/** The description of an episode, which may come in HTML from a third party. */
export function EpisodeDescription({ description }: EpisodeDescriptionProps) {
  const clean = DOMPurify.sanitize(description, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: allowedAttributes,
    RETURN_DOM: true,
  });

  // Without any tag left, it is plain text, whose line breaks are its own.
  if (!clean?.childElementCount) {
    return <p className={styles.text}>{clean?.textContent}</p>;
  }

  // Set on the clean copy, and not in a hook, which DOMPurify would apply to any other sanitize.
  // The app never leaves its document, and the other tab cannot reach it through window.opener.
  for (const link of clean.querySelectorAll('a')) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  // Without an alternative text, a screen reader would read the name of the file.
  for (const image of clean.querySelectorAll('img:not([alt])')) {
    image.setAttribute('alt', '');
  }

  return (
    <div
      className={styles.html}
      dangerouslySetInnerHTML={{ __html: clean.innerHTML }}
    />
  );
}

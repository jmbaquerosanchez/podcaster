import styles from './EpisodeDescription.module.css';

interface EpisodeDescriptionProps {
  /** The one of an `Episode`, whose HTML is already clean. */
  description: string;
}

/** The description of an episode, which may come in HTML from a third party. */
export function EpisodeDescription({ description }: EpisodeDescriptionProps) {
  // In clean HTML, a "<" that is not of a tag is written as "&lt;".
  const hasTags = description.includes('<');
  const html = { __html: description };

  // Without tags, it is plain text, whose line breaks are its own.
  return hasTags ? (
    <div className={styles.html} dangerouslySetInnerHTML={html} />
  ) : (
    <p className={styles.text} dangerouslySetInnerHTML={html} />
  );
}

import card from '../PodcastCard/PodcastCard.module.css';
import styles from './PodcastCardSkeleton.module.css';

/**
 * The grey shape of a card, while its podcast loads. It takes its size from the styles of the real
 * card, so that the two cannot stop matching.
 */
export function PodcastCardSkeleton() {
  return (
    <div className={card.card}>
      <div className={card.image} />
      <div className={card.title}>
        <div className={styles.line} />
      </div>
      <div className={card.author}>
        <div className={styles.line} />
      </div>
    </div>
  );
}

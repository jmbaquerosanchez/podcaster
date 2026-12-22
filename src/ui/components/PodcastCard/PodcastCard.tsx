import { Link } from 'react-router';
import type { Podcast } from '../../../domain/podcast';
import { PodcastImage } from '../PodcastImage/PodcastImage';
import styles from './PodcastCard.module.css';

interface PodcastCardProps {
  podcast: Podcast;
  /** Whether its image loads at once, or only when the user gets close to the card. */
  eagerImage: boolean;
}

export function PodcastCard({ podcast, eagerImage }: PodcastCardProps) {
  return (
    <Link to={`/podcast/${podcast.id}`} className={styles.card}>
      <PodcastImage
        podcast={podcast}
        loading={eagerImage ? 'eager' : 'lazy'}
        className={styles.image}
      />
      <p className={styles.title}>{podcast.title}</p>
      <p className={styles.author}>Author: {podcast.author}</p>
    </Link>
  );
}

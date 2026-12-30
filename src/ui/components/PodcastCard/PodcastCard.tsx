import { Link } from 'react-router';
import type { Podcast } from '../../../domain/podcast';
import styles from './PodcastCard.module.css';

interface PodcastCardProps {
  podcast: Podcast;
  /** Whether its image loads at once, or only when the user gets close to the card. */
  eagerImage: boolean;
  /** Whether it downloads beforehand the code of its view, which is the same for all of them. */
  prefetch: boolean;
}

export function PodcastCard({
  podcast,
  eagerImage,
  prefetch,
}: PodcastCardProps) {
  return (
    <Link
      to={`/podcast/${podcast.id}`}
      prefetch={prefetch ? 'render' : 'none'}
      className={styles.card}
    >
      {/* Without alternative text, because the title right below already names the podcast. */}
      <img
        src={podcast.imageUrl}
        alt=""
        width={340}
        height={340}
        loading={eagerImage ? 'eager' : 'lazy'}
        className={styles.image}
      />
      <p className={styles.title}>{podcast.title}</p>
      <p className={styles.author}>Author: {podcast.author}</p>
    </Link>
  );
}

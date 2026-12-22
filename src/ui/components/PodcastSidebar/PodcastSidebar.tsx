import { Link } from 'react-router';
import type { Podcast } from '../../../domain/podcast';
import { PodcastDescription } from '../PodcastDescription/PodcastDescription';
import { ViewHeading } from '../ViewHeading/ViewHeading';
import styles from './PodcastSidebar.module.css';

interface PodcastSidebarProps {
  podcast: Podcast;
}

export function PodcastSidebar({ podcast }: PodcastSidebarProps) {
  const path = `/podcast/${podcast.id}`;

  return (
    <div className={styles.sidebar}>
      <ViewHeading title={podcast.title} className={styles.heading}>
        <Link to={path} className={styles.podcast}>
          {/* Without alternative text, because the title right below already names the podcast. */}
          <img
            src={podcast.imageUrl}
            alt=""
            width={340}
            height={340}
            className={styles.image}
          />
          <span className={styles.title}>{podcast.title}</span>
        </Link>
      </ViewHeading>
      <p className={styles.author}>
        by <Link to={path}>{podcast.author}</Link>
      </p>
      {podcast.description && (
        <PodcastDescription description={podcast.description} />
      )}
    </div>
  );
}

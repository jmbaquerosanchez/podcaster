import { Link } from 'react-router';
import type { Podcast } from '../../../domain/podcast';
import { PodcastDescription } from '../PodcastDescription/PodcastDescription';
import { PodcastImage } from '../PodcastImage/PodcastImage';
import { ViewHeading } from '../ViewHeading/ViewHeading';
import styles from './PodcastSidebar.module.css';

interface PodcastSidebarProps {
  podcast: Podcast;
  /** Whether its title is the heading of the view, as in the view of the podcast. */
  titleIsViewHeading: boolean;
}

export function PodcastSidebar({
  podcast,
  titleIsViewHeading,
}: PodcastSidebarProps) {
  const path = `/podcast/${podcast.id}`;
  const link = (
    <Link to={path} className={styles.podcast}>
      <PodcastImage podcast={podcast} className={styles.image} />
      <span className={styles.title}>{podcast.title}</span>
    </Link>
  );

  return (
    <div className={styles.sidebar}>
      {titleIsViewHeading ? (
        <ViewHeading title={podcast.title} className={styles.heading}>
          {link}
        </ViewHeading>
      ) : (
        <p className={styles.heading}>{link}</p>
      )}
      <p className={styles.author}>
        by <Link to={path}>{podcast.author}</Link>
      </p>
      {podcast.description && (
        <PodcastDescription description={podcast.description} />
      )}
    </div>
  );
}

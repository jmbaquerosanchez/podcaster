import { Link } from 'react-router';
import type { Podcast } from '../../../domain/podcast';
import { PodcastDescription } from '../PodcastDescription/PodcastDescription';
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
    // From an episode, it downloads beforehand the code of the view of the podcast.
    <Link to={path} prefetch="render" className={styles.podcast}>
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

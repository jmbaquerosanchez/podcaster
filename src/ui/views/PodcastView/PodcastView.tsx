import type { PodcastDetail } from '../../../domain/podcast';
import { EpisodeTable } from '../../components/EpisodeTable/EpisodeTable';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { PodcastLayout } from '../../components/PodcastLayout/PodcastLayout';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import styles from './PodcastView.module.css';

interface PodcastViewProps {
  /** Without it, the view says that something went wrong. */
  detail: PodcastDetail | undefined;
}

export function PodcastView({ detail }: PodcastViewProps) {
  if (!detail) {
    return (
      <>
        <ViewHeading title="Podcast" className="visuallyHidden" />
        <ErrorMessage />
      </>
    );
  }

  const { podcast, totalEpisodes, episodes } = detail;
  return (
    <PodcastLayout podcast={podcast} titleIsViewHeading>
      <section>
        <h2 className={styles.total}>Episodes: {totalEpisodes}</h2>
        <div className={styles.episodes}>
          {episodes.length > 0 ? (
            <EpisodeTable detail={detail} />
          ) : (
            <p className={styles.empty}>No episodes available</p>
          )}
        </div>
      </section>
    </PodcastLayout>
  );
}

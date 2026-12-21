import { useParams } from 'react-router';
import { usePodcastDetail } from '../../../data/usePodcastDetail';
import { EpisodeTable } from '../../components/EpisodeTable/EpisodeTable';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { PodcastSidebar } from '../../components/PodcastSidebar/PodcastSidebar';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import { useReportWaiting } from '../../contexts/NavigationContext';
import { NotFoundView } from '../NotFoundView/NotFoundView';
import styles from './PodcastView.module.css';

export function PodcastView() {
  const { podcastId = '' } = useParams();
  const result = usePodcastDetail(podcastId);
  useReportWaiting(result.status === 'loading');

  if (result.status === 'loading') return null;
  if (result.status === 'notFound') return <NotFoundView />;
  if (result.status === 'error') {
    return (
      <>
        <ViewHeading title="Podcast" className="visuallyHidden" />
        <ErrorMessage />
      </>
    );
  }

  const { podcast, totalEpisodes, episodes } = result.data;
  return (
    <div className={styles.view}>
      <PodcastSidebar podcast={podcast} />
      <section>
        <h2 className={styles.total}>Episodes: {totalEpisodes}</h2>
        <div className={styles.episodes}>
          {episodes.length > 0 ? (
            <EpisodeTable detail={result.data} />
          ) : (
            <p className={styles.empty}>No episodes available</p>
          )}
        </div>
      </section>
    </div>
  );
}

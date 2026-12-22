import { useParams } from 'react-router';
import { useEpisode } from '../../../data/useEpisode';
import { AudioPlayer } from '../../components/AudioPlayer/AudioPlayer';
import { EpisodeDescription } from '../../components/EpisodeDescription/EpisodeDescription';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { PodcastLayout } from '../../components/PodcastLayout/PodcastLayout';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import { useReportWaiting } from '../../contexts/NavigationContext';
import { NotFoundView } from '../NotFoundView/NotFoundView';
import styles from './EpisodeView.module.css';

export function EpisodeView() {
  const { podcastId = '', episodeId = '' } = useParams();
  const result = useEpisode(podcastId, episodeId);
  useReportWaiting(result.status === 'loading');

  if (result.status === 'loading') return null;
  if (result.status === 'notFound') return <NotFoundView />;
  if (result.status === 'error') {
    return (
      <>
        <ViewHeading title="Episode" className="visuallyHidden" />
        <ErrorMessage />
      </>
    );
  }

  const { podcast, episode } = result.data;
  return (
    <PodcastLayout podcast={podcast} titleIsViewHeading={false}>
      <section className={styles.episode}>
        <ViewHeading title={episode.title} className={styles.title} />
        {episode.description && (
          <EpisodeDescription description={episode.description} />
        )}
        <div className={styles.player}>
          <AudioPlayer src={episode.audioUrl} name={episode.title} />
        </div>
      </section>
    </PodcastLayout>
  );
}

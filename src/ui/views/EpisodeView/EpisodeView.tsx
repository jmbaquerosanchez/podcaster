import { htmlToText } from '../../../domain/htmlToText';
import type { PodcastDetail } from '../../../domain/podcast';
import { AudioPlayer } from '../../components/AudioPlayer/AudioPlayer';
import { EpisodeDescription } from '../../components/EpisodeDescription/EpisodeDescription';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { PodcastLayout } from '../../components/PodcastLayout/PodcastLayout';
import { SharePreview } from '../../components/SharePreview/SharePreview';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import { NotFoundView } from '../NotFoundView/NotFoundView';
import styles from './EpisodeView.module.css';

interface EpisodeViewProps {
  /** The detail of its podcast. Without it, the view says that something went wrong. */
  detail: PodcastDetail | undefined;
  episodeId: string;
}

export function EpisodeView({ detail, episodeId }: EpisodeViewProps) {
  if (!detail) {
    return (
      <>
        <ViewHeading title="Episode" className="visuallyHidden" />
        <ErrorMessage />
      </>
    );
  }

  // Apple only gives the latest ones.
  const episode = detail.episodes.find(({ id }) => id === episodeId);
  if (!episode) return <NotFoundView />;

  const { podcast, shareImageUrl } = detail;
  return (
    <PodcastLayout podcast={podcast} titleIsViewHeading={false}>
      <SharePreview
        title={episode.title}
        description={
          episode.description
            ? htmlToText(episode.description)
            : `An episode of ${podcast.title}, by ${podcast.author}.`
        }
        imageUrl={shareImageUrl}
      />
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

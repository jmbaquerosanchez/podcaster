import { useTopPodcasts } from '../../../data/useTopPodcasts';
import { filterPodcasts } from '../../../domain/filterPodcasts';
import { listLength } from '../../../domain/podcast';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { PodcastCard } from '../../components/PodcastCard/PodcastCard';
import { PodcastCardSkeleton } from '../../components/PodcastCardSkeleton/PodcastCardSkeleton';
import { PodcastFilter } from '../../components/PodcastFilter/PodcastFilter';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import { useFilter } from '../../contexts/FilterContext';
import { useReportWaiting } from '../../contexts/NavigationContext';
import styles from './MainView.module.css';

/** As many as podcasts in the list, so that the page has its final height from the beginning. */
const skeletonCards = Array.from({ length: listLength }, (_, index) => index);

/**
 * How many images load at once: the two rows that fit on a desktop screen. A mobile does not
 * download more because of it, since Chrome also loads the next ones that are about to be seen.
 */
const eagerImages = 8;

export function MainView() {
  const topPodcasts = useTopPodcasts();
  useReportWaiting(topPodcasts.status === 'loading');
  const filter = useFilter();
  const found =
    topPodcasts.status === 'success'
      ? filterPodcasts(topPodcasts.data, filter.text)
      : undefined;

  return (
    <>
      <ViewHeading title="Top music podcasts" className="visuallyHidden" />
      <PodcastFilter
        text={filter.text}
        onTextChange={filter.setText}
        count={found?.length}
      />
      {topPodcasts.status === 'loading' && (
        <ul className={styles.skeleton} aria-hidden="true">
          {skeletonCards.map((index) => (
            <li key={index}>
              <PodcastCardSkeleton />
            </li>
          ))}
        </ul>
      )}
      {topPodcasts.status === 'error' && <ErrorMessage />}
      {found?.length === 0 && <p>No podcasts match your filter</p>}
      {found && found.length > 0 && (
        <ul className={styles.podcasts}>
          {found.map((podcast, index) => (
            <li key={podcast.id}>
              <PodcastCard podcast={podcast} eagerImage={index < eagerImages} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

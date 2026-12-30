import { filterPodcasts } from '../../../domain/filterPodcasts';
import type { TopPodcasts } from '../../../domain/podcast';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { PodcastCard } from '../../components/PodcastCard/PodcastCard';
import { PodcastFilter } from '../../components/PodcastFilter/PodcastFilter';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import { useFilter } from '../../contexts/FilterContext';
import styles from './MainView.module.css';

interface MainViewProps {
  /** Without them, the view says that something went wrong. */
  podcasts: TopPodcasts | undefined;
}

/**
 * How many images load at once: the two rows that fit on a desktop screen. A mobile does not
 * download more because of it, since Chrome also loads the next ones that are about to be seen.
 */
const eagerImages = 8;

export function MainView({ podcasts }: MainViewProps) {
  const filter = useFilter();
  const found = podcasts && filterPodcasts(podcasts, filter.text);

  return (
    <>
      <ViewHeading title="Top music podcasts" className="visuallyHidden" />
      <PodcastFilter
        text={filter.text}
        onTextChange={filter.setText}
        count={found?.length}
      />
      {!found && <ErrorMessage />}
      {found?.length === 0 && <p>No podcasts match your filter</p>}
      {found && found.length > 0 && (
        <ul className={styles.podcasts}>
          {found.map((podcast, index) => (
            <li key={podcast.id}>
              <PodcastCard
                podcast={podcast}
                eagerImage={index < eagerImages}
                prefetch={index === 0}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

import { filterPodcasts } from '../../../domain/filterPodcasts';
import type { TopPodcasts } from '../../../domain/podcast';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { PodcastCard } from '../../components/PodcastCard/PodcastCard';
import { PodcastFilter } from '../../components/PodcastFilter/PodcastFilter';
import { SharePreview } from '../../components/SharePreview/SharePreview';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import { useFilterText } from '../../hooks/useFilterText';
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
  const [text, setText] = useFilterText();
  const found = podcasts && filterPodcasts(podcasts, text);

  return (
    <>
      <ViewHeading title="Top music podcasts" className="visuallyHidden" />
      <SharePreview
        title="Top music podcasts"
        description="Browse the 100 most popular music podcasts and listen to their latest episodes."
      />
      <PodcastFilter text={text} onTextChange={setText} count={found?.length} />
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

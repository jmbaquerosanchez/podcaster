import { Link } from 'react-router';
import { formatDate } from '../../../domain/formatDate';
import { formatDuration } from '../../../domain/formatDuration';
import type { PodcastDetail } from '../../../domain/podcast';
import styles from './EpisodeTable.module.css';

interface EpisodeTableProps {
  detail: PodcastDetail;
}

export function EpisodeTable({ detail }: EpisodeTableProps) {
  const { podcast, totalEpisodes, episodes } = detail;

  return (
    <table className={styles.table}>
      {episodes.length < totalEpisodes && (
        <caption className={styles.caption}>
          Showing the latest {episodes.length}
        </caption>
      )}
      <thead>
        <tr>
          <th scope="col">Title</th>
          <th scope="col">Date</th>
          <th scope="col" className={styles.duration}>
            Duration
          </th>
        </tr>
      </thead>
      <tbody>
        {episodes.map(({ id, title, publishedAt, duration }, index) => (
          <tr key={id}>
            <td className={styles.title}>
              <Link
                to={`/podcast/${podcast.id}/episode/${id}`}
                // Downloads beforehand the code of the view, which is the same for all of them.
                prefetch={index === 0 ? 'render' : 'none'}
              >
                {title}
              </Link>
            </td>
            <td className={styles.date}>
              <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
            </td>
            <td className={styles.duration}>{formatDuration(duration)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

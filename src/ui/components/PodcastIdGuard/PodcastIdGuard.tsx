import { Outlet, useParams } from 'react-router';
import { isPodcastId } from '../../../domain/isPodcastId';
import { NotFoundView } from '../../views/NotFoundView/NotFoundView';

/**
 * Around the views of a podcast. If the identifier of the URL cannot be of any, they are not
 * mounted, so nothing is requested. If it changes, they start over with the new podcast.
 */
export function PodcastIdGuard() {
  const { podcastId = '' } = useParams();

  return isPodcastId(podcastId) ? <Outlet key={podcastId} /> : <NotFoundView />;
}

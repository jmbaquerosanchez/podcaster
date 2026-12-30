import {
  data,
  Outlet,
  useLoaderData,
  useParams,
  type ClientLoaderFunctionArgs,
  type HeadersArgs,
  type LoaderFunctionArgs,
  type ShouldRevalidateFunctionArgs,
} from 'react-router';
import { loadPodcastDetail } from '../data/podcastDetail.server';
import { EpisodeView } from '../ui/views/EpisodeView/EpisodeView';
import { NotFoundView } from '../ui/views/NotFoundView/NotFoundView';
import { PodcastView } from '../ui/views/PodcastView/PodcastView';
import { cachePolicy } from './cachePolicy';

/**
 * What the views of a podcast and of an episode share: Apple gives the data of both at once. The
 * parameters of the route inside also get here, and with them, whether there is an episode.
 */
export async function loader({ params, request }: LoaderFunctionArgs) {
  const { podcastId = '', episodeId } = params;
  const result = await loadPodcastDetail(podcastId, request.signal);

  if (result.status === 'error') {
    // If it were returned, the browser would take it as the data of the podcast, and would not ask
    // for them again.
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- How React Router gives a status to an error
    throw data(null, { status: 500, headers: cachePolicy.never });
  }
  if (
    result.status === 'notFound' ||
    (episodeId !== undefined &&
      !result.data.episodes.some(({ id }) => id === episodeId))
  ) {
    return data(result, { status: 404, headers: cachePolicy.brief });
  }
  return data(result, {
    headers: result.listFailed ? cachePolicy.brief : cachePolicy.page,
  });
}

/**
 * Asks for the same as without it. It is here because with it a link with `prefetch` only downloads
 * the code of these views, and not the data of the podcast.
 */
export function clientLoader({ serverLoader }: ClientLoaderFunctionArgs) {
  return serverLoader<typeof loader>();
}

export function headers({ loaderHeaders }: HeadersArgs) {
  return loaderHeaders;
}

/** From a podcast to its episodes and back, the browser already has all the data. */
export function shouldRevalidate({
  currentParams,
  nextParams,
}: ShouldRevalidateFunctionArgs) {
  return currentParams.podcastId !== nextParams.podcastId;
}

/** When Apple fails, or when the data do not even arrive: without a connection, for one. */
export function ErrorBoundary() {
  const { episodeId } = useParams();
  return episodeId === undefined ? (
    <PodcastView detail={undefined} />
  ) : (
    <EpisodeView detail={undefined} episodeId={episodeId} />
  );
}

export default function PodcastDetail() {
  const { podcastId } = useParams();
  const result = useLoaderData<typeof loader>();

  if (result.status === 'notFound') return <NotFoundView />;
  return (
    <Outlet
      // If the podcast changes, its views start over with the new one.
      key={podcastId}
      context={result.data}
    />
  );
}

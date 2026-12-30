import {
  data,
  useLoaderData,
  type HeadersArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { loadTopPodcasts } from '../data/topPodcasts.server';
import { MainView } from '../ui/views/MainView/MainView';
import { cachePolicy } from './cachePolicy';

export async function loader({ request }: LoaderFunctionArgs) {
  const podcasts = await loadTopPodcasts(request.signal);

  if (!podcasts) {
    return data({ podcasts }, { status: 500, headers: cachePolicy.never });
  }
  return data(
    {
      // Without the descriptions, which this view does not show and would travel in the page.
      podcasts: podcasts.map(({ id, title, author, imageUrl }) => ({
        id,
        title,
        author,
        imageUrl,
      })),
    },
    { headers: cachePolicy.page },
  );
}

export function headers({ loaderHeaders }: HeadersArgs) {
  return loaderHeaders;
}

/** When the browser asks for the data and they do not even arrive: without a connection, for one. */
export function ErrorBoundary() {
  return <MainView podcasts={undefined} />;
}

export default function Main() {
  const { podcasts } = useLoaderData<typeof loader>();
  return <MainView podcasts={podcasts} />;
}

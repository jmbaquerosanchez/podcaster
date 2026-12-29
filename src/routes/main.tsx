import {
  data,
  useLoaderData,
  type HeadersArgs,
  type LoaderFunctionArgs,
} from 'react-router';
import { loadTopPodcasts } from '../data/topPodcasts.server';
import { MainView } from '../ui/views/MainView/MainView';
import { headers as cdnHeaders } from './browserOnly';

export async function loader({ request }: LoaderFunctionArgs) {
  const podcasts = await loadTopPodcasts(request.signal);

  // The CDN must not keep the error, or it would be seen long after Apple is back.
  if (!podcasts) {
    return data(
      { podcasts },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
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
    { headers: cdnHeaders() },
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

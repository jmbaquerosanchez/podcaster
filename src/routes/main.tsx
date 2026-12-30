import { useEffect } from 'react';
import {
  data,
  useLoaderData,
  type ClientLoaderFunctionArgs,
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

type LoadedList = ReturnType<typeof useLoaderData<typeof loader>>;

/** The list that the browser already has, and when it got it. Reloading the page empties it. */
let kept: { list: LoadedList; since: number } | undefined;

/** How long it is shown without asking for another one, in milliseconds. */
const keptFor = 5 * 60 * 1000;

/**
 * Coming back to the list does not ask for it again. The cache of the browser would hardly help: it
 * counts the time since the server made the answer, and the CDN may have had it for an hour.
 */
export async function clientLoader({ serverLoader }: ClientLoaderFunctionArgs) {
  if (kept && Date.now() - kept.since < keptFor) return kept.list;
  return serverLoader<typeof loader>();
}

export function headers({ loaderHeaders }: HeadersArgs) {
  return loaderHeaders;
}

/** When the browser asks for the data and they do not even arrive: without a connection, for one. */
export function ErrorBoundary() {
  return <MainView podcasts={undefined} />;
}

export default function Main() {
  const list = useLoaderData<typeof loader>();

  // Here and not in the loader, to keep also the list that comes in the page. With
  // `clientLoader.hydrate` the loader would get it too, but React Router would take it as a
  // navigation, and would undo what the user had scrolled in the meantime.
  useEffect(() => {
    if (list.podcasts && list !== kept?.list) {
      kept = { list, since: Date.now() };
    }
  }, [list]);

  return <MainView podcasts={list.podcasts} />;
}

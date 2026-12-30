import { render } from '@testing-library/react';
import { createRoutesStub, Outlet } from 'react-router';
import Episode from '../routes/episode';
import Main, * as main from '../routes/main';
import NotFound, * as notFound from '../routes/notFound';
import Podcast from '../routes/podcast';
import PodcastDetail, * as podcastDetail from '../routes/podcastDetail';
import { App } from '../ui/App';

/** What the server sends already rendered. Here the loaders run after mounting the app. */
const HydrateFallback = () => null;

/** The same routes as in src/routes.ts. */
const Stub = createRoutesStub([
  {
    Component: () => (
      <App>
        <Outlet />
      </App>
    ),
    children: [
      {
        index: true,
        loader: main.loader,
        HydrateFallback,
        Component: Main,
        ErrorBoundary: main.ErrorBoundary,
      },
      {
        path: 'podcast/:podcastId',
        loader: podcastDetail.loader,
        shouldRevalidate: podcastDetail.shouldRevalidate,
        HydrateFallback,
        Component: PodcastDetail,
        ErrorBoundary: podcastDetail.ErrorBoundary,
        children: [
          { index: true, Component: Podcast },
          { path: 'episode/:episodeId', Component: Episode },
        ],
      },
      {
        path: '*',
        loader: notFound.loader,
        HydrateFallback,
        Component: NotFound,
        ErrorBoundary: notFound.ErrorBoundary,
      },
    ],
  },
]);

/**
 * Mounts the whole app as if the user had opened `path`. The loaders run here and not in a server,
 * so the view is empty until its data arrive. What the server sends is tested in src/routes.
 */
export function renderApp(path: string) {
  render(<Stub initialEntries={[path]} />);
}

import { Route, Routes } from 'react-router';
import { PodcastIdGuard } from './components/PodcastIdGuard/PodcastIdGuard';
import { EpisodeView } from './views/EpisodeView/EpisodeView';
import { MainView } from './views/MainView/MainView';
import { NotFoundView } from './views/NotFoundView/NotFoundView';
import { PodcastView } from './views/PodcastView/PodcastView';

/** The routes that only the browser can render. Each one leaves when the server renders it. */
export function BrowserRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MainView />} />
      <Route path="/podcast/:podcastId" element={<PodcastIdGuard />}>
        <Route index element={<PodcastView />} />
        <Route path="episode/:episodeId" element={<EpisodeView />} />
      </Route>
      <Route path="*" element={<NotFoundView />} />
    </Routes>
  );
}

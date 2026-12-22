import { Route, Routes } from 'react-router';
import styles from './App.module.css';
import { Header } from './components/Header/Header';
import { PodcastIdGuard } from './components/PodcastIdGuard/PodcastIdGuard';
import { FilterProvider } from './contexts/FilterContext';
import { NavigationProvider } from './contexts/NavigationContext';
import { ViewFocusProvider } from './contexts/ViewFocusContext';
import { EpisodeView } from './views/EpisodeView/EpisodeView';
import { MainView } from './views/MainView/MainView';
import { NotFoundView } from './views/NotFoundView/NotFoundView';
import { PodcastView } from './views/PodcastView/PodcastView';

export function App() {
  return (
    <NavigationProvider>
      <div className={styles.page}>
        <Header />
        <main>
          <ViewFocusProvider>
            <FilterProvider>
              <Routes>
                <Route path="/" element={<MainView />} />
                <Route path="/podcast/:podcastId" element={<PodcastIdGuard />}>
                  <Route index element={<PodcastView />} />
                  <Route path="episode/:episodeId" element={<EpisodeView />} />
                </Route>
                <Route path="*" element={<NotFoundView />} />
              </Routes>
            </FilterProvider>
          </ViewFocusProvider>
        </main>
      </div>
    </NavigationProvider>
  );
}

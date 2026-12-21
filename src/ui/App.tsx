import { Route, Routes } from 'react-router';
import styles from './App.module.css';
import { Header } from './components/Header/Header';
import { NavigationProvider } from './contexts/NavigationContext';
import { ViewFocusProvider } from './contexts/ViewFocusContext';
import { MainView } from './views/MainView/MainView';
import { NotFoundView } from './views/NotFoundView/NotFoundView';

export function App() {
  return (
    <NavigationProvider>
      <div className={styles.page}>
        <Header />
        <main>
          <ViewFocusProvider>
            <Routes>
              <Route path="/" element={<MainView />} />
              <Route path="*" element={<NotFoundView />} />
            </Routes>
          </ViewFocusProvider>
        </main>
      </div>
    </NavigationProvider>
  );
}

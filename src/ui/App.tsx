import { Route, Routes, useLocation } from 'react-router';
import styles from './App.module.css';
import { Header } from './components/Header/Header';
import { NavigationProvider } from './contexts/NavigationContext';
import { ViewFocusProvider } from './contexts/ViewFocusContext';
import { MainView } from './views/MainView/MainView';
import { NotFoundView } from './views/NotFoundView/NotFoundView';

export function App() {
  const { pathname } = useLocation();

  return (
    <NavigationProvider>
      <div className={styles.page}>
        <Header />
        <main>
          <ViewFocusProvider>
            {/*
              Each path mounts its view anew. Otherwise, going in the history between two
              paths of the same route would keep the view, with the data of the first one. With nested routes, move
              the key to the component that asks for the data: here it would also mount anew the
              layout that they share.
            */}
            <Routes key={pathname}>
              <Route path="/" element={<MainView />} />
              <Route path="*" element={<NotFoundView />} />
            </Routes>
          </ViewFocusProvider>
        </main>
      </div>
    </NavigationProvider>
  );
}

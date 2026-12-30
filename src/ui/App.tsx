import type { ReactNode } from 'react';
import styles from './App.module.css';
import { Header } from './components/Header/Header';
import { FilterProvider } from './contexts/FilterContext';
import { ViewFocusProvider } from './contexts/ViewFocusContext';

interface AppProps {
  /** The view of the current route. */
  children: ReactNode;
}

/** What surrounds every view, and stays when the view changes. */
export function App({ children }: AppProps) {
  return (
    <div className={styles.page}>
      <Header />
      <ViewFocusProvider>
        <main>
          <FilterProvider>{children}</FilterProvider>
        </main>
      </ViewFocusProvider>
    </div>
  );
}

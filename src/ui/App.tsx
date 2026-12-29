import type { ReactNode } from 'react';
import styles from './App.module.css';
import { Header } from './components/Header/Header';
import { FilterProvider } from './contexts/FilterContext';
import { NavigationProvider } from './contexts/NavigationContext';
import { ViewFocusProvider } from './contexts/ViewFocusContext';

interface AppProps {
  /** The view of the current route. */
  children: ReactNode;
}

/** What surrounds every view, and stays when the view changes. */
export function App({ children }: AppProps) {
  return (
    <NavigationProvider>
      <div className={styles.page}>
        <Header />
        <main>
          <ViewFocusProvider>
            <FilterProvider>{children}</FilterProvider>
          </ViewFocusProvider>
        </main>
      </div>
    </NavigationProvider>
  );
}

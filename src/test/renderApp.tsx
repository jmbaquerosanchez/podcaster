import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { App } from '../ui/App';
import { BrowserRoutes } from '../ui/BrowserRoutes';
import { MainView } from '../ui/views/MainView/MainView';

/** Mounts the whole app as if the user had opened `path`. */
export function renderApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App>
        <Routes>
          <Route index element={<MainView />} />
          <Route path="*" element={<BrowserRoutes />} />
        </Routes>
      </App>
    </MemoryRouter>,
  );
}

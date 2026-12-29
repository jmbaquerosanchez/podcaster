import { render } from '@testing-library/react';
import { createRoutesStub, Outlet } from 'react-router';
import Main, { ErrorBoundary, loader } from '../routes/main';
import { App } from '../ui/App';
import { BrowserRoutes } from '../ui/BrowserRoutes';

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
        loader,
        Component: Main,
        ErrorBoundary,
        HydrateFallback: () => null,
      },
      { path: '*', Component: BrowserRoutes },
    ],
  },
]);

/**
 * Mounts the whole app as if the user had opened `path`. The loaders run here and not in a server,
 * so the main view is empty until its podcasts arrive. What the server sends is tested in src/routes.
 */
export function renderApp(path: string) {
  render(<Stub initialEntries={[path]} />);
}

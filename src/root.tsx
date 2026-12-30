import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';
import { App } from './ui/App';
import './ui/global.css';

/** The document of every page. */
export default function Root() {
  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="Browse the 100 most popular music podcasts and listen to their latest episodes."
        />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <title>Podcaster</title>
        <Meta />
        <Links />
      </head>
      <body>
        <App>
          <Outlet />
          <ScrollRestoration />
        </App>
        <Scripts />
      </body>
    </html>
  );
}

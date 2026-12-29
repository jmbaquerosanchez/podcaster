import { Links, Meta, Outlet, Scripts } from 'react-router';
import { App } from './ui/App';
import './ui/global.css';

// Apart from the element, because the accessibility linter cannot read import.meta.
const apiUrl = import.meta.env.VITE_API_URL;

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
        {/* Opens the connection before the JavaScript runs. Without crossOrigin, fetch would not use it. */}
        <link rel="preconnect" href={apiUrl} crossOrigin="anonymous" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <title>Podcaster</title>
        <Meta />
        <Links />
      </head>
      <body>
        <App>
          <Outlet />
        </App>
        <Scripts />
      </body>
    </html>
  );
}

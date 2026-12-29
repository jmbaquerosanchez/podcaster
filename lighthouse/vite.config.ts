import { getResponse } from 'msw';
import { mergeConfig, type Plugin } from 'vite';
import { apiUrl, handlers, imagesUrl } from '../src/test/handlers';
import viteConfig from '../vite.config';
import { origin } from './config.js';

// Apart from build, so that `npm run preview` never serves this one. react-router.config.ts reads it.
process.env.BUILD_DIRECTORY = '.lighthouseci/build';

/**
 * Builds and serves the app for Lighthouse like in production, but with the fixed responses of the
 * tests instead of the API, so that a failure of the API does not block a PR.
 */
export default mergeConfig(viteConfig, {
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(fixed(apiUrl)),
  },
  plugins: [fixedResponses()],
});

/**
 * Where the preview server answers for `https://<host>/<path>`: `/fixed/<host>/<path>`. With its
 * origin, because the code of the server also asks for the data, and there a path is not enough.
 */
function fixed(url: string) {
  return url.replace('https://', `${origin}/fixed/`);
}

/** Answers `/fixed/<host>/<path>` with the fixed response of `https://<host>/<path>`. */
function fixedResponses(): Plugin {
  return {
    name: 'fixed-responses',
    configurePreviewServer({ middlewares }) {
      middlewares.use('/fixed', (req, res, next) => {
        const url = `https:/${req.url ?? ''}`;

        getResponse(handlers, new Request(url))
          .then(async (response) => {
            if (!response) throw new Error(`${url} has no fixed response`);
            const type = response.headers.get('Content-Type') ?? '';
            res.statusCode = response.status;
            res.setHeader('Content-Type', type);
            if (!type.startsWith('application/json')) {
              res.end(Buffer.from(await response.arrayBuffer()));
              return;
            }
            // The images in the responses also come from here, not from the network.
            const body = await response.text();
            res.end(body.replaceAll(`${imagesUrl}/`, `${fixed(imagesUrl)}/`));
          })
          .catch(next);
      });
    },
  };
}

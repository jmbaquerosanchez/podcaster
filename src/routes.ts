import { index, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  route('assets/*', 'routes/missingAsset.ts'),
  index('routes/main.tsx'),
  route('podcast/:podcastId', 'routes/podcastDetail.tsx', [
    index('routes/podcast.tsx'),
    route('episode/:episodeId', 'routes/episode.tsx'),
  ]),
  route('*', 'routes/notFound.tsx'),
] satisfies RouteConfig;

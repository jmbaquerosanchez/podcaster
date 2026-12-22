import { http, HttpResponse, type RequestHandler } from 'msw';
import operaThatMoves from './apple/operaThatMoves.json' with { type: 'json' };
import songExploder from './apple/songExploder.json' with { type: 'json' };
import topPodcasts from './apple/topPodcasts.json' with { type: 'json' };

/**
 * The address of the API and the host of its images, for the tests and Lighthouse. None of
 * them writes the addresses again.
 */
export const apiUrl = 'https://itunes.apple.com';
export const imagesUrl = 'https://is1-ssl.mzstatic.com';

export const topPodcastsUrl = `${apiUrl}/us/rss/toppodcasts/limit=100/genre=1310/json`;

/**
 * Matches the request for the detail of a podcast. With its URL as a text, MSW would not look at
 * the parameters, and all the podcasts would have the same response.
 */
export function podcastDetailRequest(id: string) {
  const url = `${apiUrl}/lookup?id=${id}&media=podcast&entity=podcastEpisode&limit=20`;
  return ({ request }: { request: Request }) => request.url === url;
}

// The comment makes it weigh as much as the average real one, so that Lighthouse notices the images.
const cover = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="340">
  <rect width="340" height="340" fill="#3177b2"/>
  <circle cx="170" cy="170" r="80" fill="#fff"/>
  <!--${'.'.repeat(13_800)}-->
</svg>`;

/**
 * The fixed responses from Apple, shared by the three test seams and Lighthouse. They are the real
 * ones of 17 December 2026, with the email addresses of the list replaced and the description of
 * one episode rewritten in HTML, because none of the real ones had it.
 */
export const handlers: RequestHandler[] = [
  http.get(topPodcastsUrl, () => HttpResponse.json(topPodcasts)),
  // In the list, and with more episodes than the 20 that Apple gives. The description of its
  // second one is the one in HTML.
  http.get(podcastDetailRequest('788236947'), () =>
    HttpResponse.json(songExploder),
  ),
  // Out of the list, with all its episodes and none of their durations.
  http.get(podcastDetailRequest('1043486594'), () =>
    HttpResponse.json(operaThatMoves),
  ),
  // It does not exist.
  http.get(podcastDetailRequest('404'), () =>
    HttpResponse.json({ resultCount: 0, results: [] }),
  ),
  http.get(`${imagesUrl}/image/*`, () =>
    HttpResponse.text(cover, { headers: { 'Content-Type': 'image/svg+xml' } }),
  ),
];

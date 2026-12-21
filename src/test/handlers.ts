import { http, HttpResponse, type RequestHandler } from 'msw';
import topPodcasts from './apple/topPodcasts.json' with { type: 'json' };

/**
 * The address of the API and the host of its images, for the tests and Lighthouse. None of
 * them writes the addresses again.
 */
export const apiUrl = 'https://itunes.apple.com';
export const imagesUrl = 'https://is1-ssl.mzstatic.com';

export const topPodcastsUrl = `${apiUrl}/us/rss/toppodcasts/limit=100/genre=1310/json`;

// The comment makes it weigh as much as the average real one, so that Lighthouse notices the images.
const cover = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="340">
  <rect width="340" height="340" fill="#3177b2"/>
  <circle cx="170" cy="170" r="80" fill="#fff"/>
  <!--${'.'.repeat(13_800)}-->
</svg>`;

/**
 * The fixed responses from Apple, shared by the three test seams and Lighthouse. The list is the
 * real one of 17 December 2026, with its email addresses replaced.
 */
export const handlers: RequestHandler[] = [
  http.get(topPodcastsUrl, () => HttpResponse.json(topPodcasts)),
  http.get(`${imagesUrl}/image/*`, () =>
    HttpResponse.text(cover, { headers: { 'Content-Type': 'image/svg+xml' } }),
  ),
];

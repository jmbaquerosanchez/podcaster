import { useFromPodcastDetail } from './usePodcastDetail';

/**
 * An episode, looked for among the latest ones that the detail of its podcast gives. Its podcast
 * comes with it, for the sidebar.
 */
export function useEpisode(podcastId: string, episodeId: string) {
  return useFromPodcastDetail(podcastId, ({ podcast, episodes }) => {
    const episode = episodes.find(({ id }) => id === episodeId);
    return episode && { podcast, episode };
  });
}

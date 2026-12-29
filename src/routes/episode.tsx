import { useOutletContext, useParams } from 'react-router';
import type { PodcastDetail } from '../domain/podcast';
import { EpisodeView } from '../ui/views/EpisodeView/EpisodeView';

export default function Episode() {
  const { episodeId = '' } = useParams();
  const detail = useOutletContext<PodcastDetail | undefined>();
  return <EpisodeView detail={detail} episodeId={episodeId} />;
}

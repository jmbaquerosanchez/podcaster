import { useOutletContext } from 'react-router';
import type { PodcastDetail } from '../domain/podcast';
import { PodcastView } from '../ui/views/PodcastView/PodcastView';

export default function Podcast() {
  const detail = useOutletContext<PodcastDetail>();
  return <PodcastView detail={detail} />;
}

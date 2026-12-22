import { useState } from 'react';
import type { Podcast } from '../../../domain/podcast';
import { reportError, reportWarning } from '../../../observability/report';

interface PodcastImageProps {
  podcast: Podcast;
  className?: string | undefined;
  /** Whether it loads at once, or only when the user gets close to it. */
  loading?: 'eager' | 'lazy';
}

/**
 * The image of a podcast. If it does not load, it tries the one Apple links to. Both are reported,
 * because an image that does not load means that Apple has changed something.
 */
export function PodcastImage({
  podcast,
  className,
  loading,
}: PodcastImageProps) {
  const { id, imageUrl, fallbackImageUrl } = podcast;
  // The URL that failed, and not a flag, so that another podcast starts with its own image.
  const [failedUrl, setFailedUrl] = useState<string>();
  const src =
    fallbackImageUrl !== undefined && failedUrl === imageUrl
      ? fallbackImageUrl
      : imageUrl;

  function handleError() {
    if (fallbackImageUrl !== undefined && src === imageUrl) {
      reportWarning(
        'An image did not load, so the one Apple links to is shown',
        {
          podcastId: id,
          url: imageUrl,
        },
      );
      setFailedUrl(imageUrl);
      return;
    }
    reportError(new Error('The image of a podcast did not load'), {
      podcastId: id,
      url: src,
    });
  }

  return (
    // Without alternative text, because the title right next to it already names the podcast.
    <img
      src={src}
      alt=""
      width={340}
      height={340}
      loading={loading}
      className={className}
      onError={handleError}
    />
  );
}

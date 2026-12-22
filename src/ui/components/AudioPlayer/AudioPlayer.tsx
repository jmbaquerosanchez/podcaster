import { useEffect, useRef, useState } from 'react';
import styles from './AudioPlayer.module.css';

interface AudioPlayerProps {
  src: string;
  /** Its accessible name. */
  name: string;
}

/**
 * The native player of the browser. Like the far images, its audio is not downloaded until it is
 * wanted.
 *
 * Chrome draws its controls before knowing their width, and arranges them a moment later: its own
 * code admits "a bad frame". It measures the player with a ResizeObserver and arranges them in a
 * task of their own, so the player is hidden until it has been measured here too and one more task
 * has run, which comes after Chrome's. Otherwise the controls would move in front of the user.
 */
export function AudioPlayer({ src, name }: AudioPlayerProps) {
  const player = useRef<HTMLAudioElement>(null);
  const [arranged, setArranged] = useState(false);

  useEffect(() => {
    const element = player.current;
    if (!element) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      observer.disconnect();
      timer = setTimeout(() => {
        setArranged(true);
      });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  return (
    // eslint-disable-next-line jsx-a11y/media-has-caption -- Apple gives no transcript.
    <audio
      ref={player}
      controls
      preload="none"
      src={src}
      aria-label={name}
      className={arranged ? styles.player : styles.arranging}
    />
  );
}

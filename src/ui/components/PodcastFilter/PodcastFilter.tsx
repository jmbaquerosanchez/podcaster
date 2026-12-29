import { useEffect, useEffectEvent, useRef } from 'react';
import styles from './PodcastFilter.module.css';

interface PodcastFilterProps {
  text: string;
  onTextChange: (text: string) => void;
  /** How many podcasts match the text. Without it, the counter is empty. */
  count: number | undefined;
}

export function PodcastFilter({
  text,
  onTextChange,
  count,
}: PodcastFilterProps) {
  const field = useRef<HTMLInputElement>(null);

  // The page arrives with the field, so there may be something typed before React runs, and React
  // does not find out on its own.
  const applyWhatIsTyped = useEffectEvent(() => {
    const typed = field.current?.value ?? '';
    if (typed !== text) onTextChange(typed);
  });
  useEffect(() => {
    applyWhatIsTyped();
  }, []);

  return (
    <div className={styles.filter}>
      {/* Its role is "status": a screen reader announces it when it changes. */}
      <output className={styles.counter}>
        {count !== undefined && (
          <>
            {count}{' '}
            <span className="visuallyHidden">
              {count === 1 ? 'podcast' : 'podcasts'}
            </span>
          </>
        )}
      </output>
      <input
        ref={field}
        type="search"
        aria-label="Filter podcasts"
        placeholder="Filter podcasts..."
        value={text}
        onChange={(event) => {
          onTextChange(event.target.value);
        }}
        className={styles.field}
      />
    </div>
  );
}

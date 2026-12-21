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

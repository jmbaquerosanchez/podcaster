import { useEffect, useState } from 'react';
import { useNavigation } from 'react-router';
import styles from './NavigationIndicator.module.css';

/** How long a wait has to be to show it, in milliseconds. A shorter one is hardly noticed. */
const noticeableWait = 200;

/** Shows that the next view is still waiting for its data, with the previous one on the screen. */
export function NavigationIndicator() {
  const waiting = useNavigation().state !== 'idle';
  const [noticeable, setNoticeable] = useState(false);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setNoticeable(true);
    }, noticeableWait);
    return () => {
      clearTimeout(timer);
      setNoticeable(false);
    };
  }, [waiting]);

  const shown = waiting && noticeable;
  return (
    <>
      {shown && (
        <div
          role="progressbar"
          aria-label="Loading"
          className={styles.indicator}
        />
      )}
      {/* A screen reader only announces what changes inside it, so it is there from the beginning. */}
      <output className="visuallyHidden">{shown && 'Loading'}</output>
    </>
  );
}

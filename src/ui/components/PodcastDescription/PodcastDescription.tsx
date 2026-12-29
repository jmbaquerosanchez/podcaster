import { useId, useLayoutEffect, useRef, useState } from 'react';
import styles from './PodcastDescription.module.css';

interface PodcastDescriptionProps {
  description: string;
}

export function PodcastDescription({ description }: PodcastDescriptionProps) {
  const id = useId();
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  // Only the CSS knows how many lines it takes, so it is measured: a short one shows no button.
  const [cut, setCut] = useState(false);

  // Before the first paint when the view opens from another one, so that the button does not appear late.
  useLayoutEffect(() => {
    const element = paragraph.current;
    // Expanded, nothing is cut: what was measured before is kept, and with it the button.
    if (expanded || !element) return;
    const measure = () => {
      setCut(element.scrollHeight > element.clientHeight);
    };
    measure();
    // Its width only changes with the window: turning the phone or going to desktop.
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('resize', measure);
    };
  }, [expanded, description]);

  return (
    <>
      <h2 className={styles.heading}>Description:</h2>
      <p
        id={id}
        ref={paragraph}
        className={expanded ? styles.description : styles.cut}
      >
        {description}
      </p>
      {/* Also when it is not needed, only for its space: the page arrives before anything can be
          measured, and showing it later would push the episodes. */}
      <button
        type="button"
        className={cut || expanded ? styles.toggle : styles.spare}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => {
          setExpanded(!expanded);
        }}
      >
        {expanded ? 'Show less' : 'Show more'}
      </button>
    </>
  );
}

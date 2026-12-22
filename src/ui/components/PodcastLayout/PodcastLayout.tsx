import type { ReactNode } from 'react';
import type { Podcast } from '../../../domain/podcast';
import { PodcastSidebar } from '../PodcastSidebar/PodcastSidebar';
import styles from './PodcastLayout.module.css';

interface PodcastLayoutProps {
  podcast: Podcast;
  /** Whether the title of the podcast is the heading of the view. */
  titleIsViewHeading: boolean;
  /** What the view shows next to the sidebar, or below it on a mobile. */
  children: ReactNode;
}

/** The views of a podcast and of an episode: the same sidebar, and next to it what each one shows. */
export function PodcastLayout({
  podcast,
  titleIsViewHeading,
  children,
}: PodcastLayoutProps) {
  return (
    <div className={styles.layout}>
      <PodcastSidebar
        podcast={podcast}
        titleIsViewHeading={titleIsViewHeading}
      />
      {children}
    </div>
  );
}

import { Link } from 'react-router';
import { NavigationIndicator } from '../NavigationIndicator/NavigationIndicator';
import styles from './Header.module.css';

export function Header() {
  return (
    <header className={styles.header}>
      {/* Downloads beforehand the code of the list. If it could not arrive later, without a
          connection, the browser would show an error page of its own. */}
      <Link to="/" prefetch="render" className={styles.title}>
        Podcaster
      </Link>
      <NavigationIndicator />
    </header>
  );
}

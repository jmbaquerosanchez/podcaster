import { useState } from 'react';
import { useLocation } from 'react-router';

/** The text of the filter, which is in the URL: `/?q=rock`. */
export function useFilterText() {
  const { key, search } = useLocation();
  const [typed, setTyped] = useState<{ text: string; key: string }>();

  function setText(text: string) {
    setTyped({ text, key });
    // Without a navigation of React Router, which would render again every link of the list. It
    // reads this URL when the user goes back to it.
    const url = new URL(window.location.href);
    if (text) url.searchParams.set('q', text);
    else url.searchParams.delete('q');
    window.history.replaceState(window.history.state, '', url);
  }

  // After a navigation, like the one of a link to the list, the URL counts and not what was typed.
  const text =
    typed?.key === key ? typed.text : new URLSearchParams(search).get('q');
  return [text ?? '', setText] as const;
}

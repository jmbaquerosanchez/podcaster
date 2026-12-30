import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router';

interface ViewFocusProviderProps {
  children: ReactNode;
}

type HeadingRef = RefObject<HTMLHeadingElement | null>;

const ViewFocusContext = createContext<HeadingRef | undefined>(undefined);

/**
 * Decides where each new view is seen from, and what has the focus:
 *
 * - The one that a link opens, from the top and with the focus on its heading, so that a screen
 *   reader announces it.
 * - Going back or forward, where it was, with the focus on the link that was opened from it. If the
 *   link is not there any more, like the first one.
 *
 * Opening the app is not a change of view: there the focus stays where the browser puts it.
 *
 * `<ScrollRestoration>` has to be among the children. It moves the page before this looks at it.
 */
export function ViewFocusProvider({ children }: ViewFocusProviderProps) {
  const location = useLocation();
  const goesThroughHistory = useNavigationType() === NavigationType.Pop;
  const current = useRef(location);
  /** The path that was opened from each entry of the history. */
  const openedPaths = useRef(new Map<string, string>());
  const heading = useRef<HTMLHeadingElement>(null);
  const announcement = useRef<HTMLOutputElement>(null);

  // A layout effect, so that the page is not seen for a moment where it is not going to stay.
  useLayoutEffect(() => {
    const previous = current.current;
    current.current = location;
    if (previous.pathname === location.pathname) return;

    if (!goesThroughHistory) {
      openedPaths.current.set(previous.key, location.pathname);
    }
    const openedPath =
      goesThroughHistory && openedPaths.current.get(location.key);
    const openedLink =
      openedPath &&
      document.querySelector<HTMLElement>(`a[href="${openedPath}"]`);

    if (openedLink) {
      openedLink.focus();
    } else {
      document.documentElement.scrollTop = 0;
      // The view is already seen from the top, where a tall heading may not fit whole.
      heading.current?.focus({ preventScroll: true });
    }
    // The focus on the link does not say which view it is.
    if (announcement.current) {
      announcement.current.textContent = openedLink
        ? (heading.current?.textContent ?? '')
        : '';
    }
  }, [location, goesThroughHistory]);

  return (
    <ViewFocusContext value={heading}>
      {children}
      {/* Its text is not of React: it changes at once with the focus, without another render. */}
      <output ref={announcement} className="visuallyHidden" />
    </ViewFocusContext>
  );
}

/** The ref for the heading of a view, which receives the focus when the view opens. */
export function useViewFocus() {
  const heading = useContext(ViewFocusContext);
  if (!heading) {
    throw new Error('useViewFocus needs a ViewFocusProvider above it');
  }
  return heading;
}

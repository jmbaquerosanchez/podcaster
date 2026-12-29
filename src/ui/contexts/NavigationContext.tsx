import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigation } from 'react-router';

/**
 * - `changing`: the view has just changed, whether it has its data or not.
 * - `waiting`: the data of the view have not arrived yet. If they come from the server, the previous
 *   view is still on the screen. If they come from the API, the new one is, without them.
 */
type NavigationStatus = 'idle' | 'changing' | 'waiting';

interface NavigationProviderProps {
  children: ReactNode;
}

/**
 * How long the indicator is shown at least, in milliseconds. With the data in the cache,
 * the change is too fast to be noticed.
 */
const shortestChange = 300;

const NavigationContext = createContext<NavigationStatus | undefined>(
  undefined,
);

/** Apart from the status, so that a view does not render again each time the status changes. */
const ReportWaitingContext = createContext<
  ((waiting: boolean) => void) | undefined
>(undefined);

/**
 * Knows whether there is a navigation under way. Opening the app is not one, but its first view
 * may also have to wait for its data.
 */
export function NavigationProvider({ children }: NavigationProviderProps) {
  // The router gives another object in each navigation, also when going back to the same place.
  const location = useLocation();
  const [settled, setSettled] = useState(location);
  const waitingForServer = useNavigation().state !== 'idle';
  const [waitingForApi, setWaitingForApi] = useState(false);
  const waiting = waitingForServer || waitingForApi;
  const changing = location !== settled;

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(location);
    }, shortestChange);
    return () => {
      clearTimeout(timer);
    };
  }, [location]);

  return (
    <ReportWaitingContext value={setWaitingForApi}>
      <NavigationContext
        value={waiting ? 'waiting' : changing ? 'changing' : 'idle'}
      >
        {children}
      </NavigationContext>
    </ReportWaitingContext>
  );
}

export function useNavigationStatus() {
  const status = useContext(NavigationContext);
  if (!status) {
    throw new Error('useNavigationStatus needs a NavigationProvider above it');
  }
  return status;
}

/** With it, a view says whether it is waiting for the API. If it closes, it no longer is. */
export function useReportWaiting(waiting: boolean) {
  const reportWaiting = useContext(ReportWaitingContext);
  if (!reportWaiting) {
    throw new Error('useReportWaiting needs a NavigationProvider above it');
  }

  // A layout effect, so that the wait for the server and this one are a single one: with a gap in
  // between, a screen reader would announce the load twice.
  useLayoutEffect(() => {
    if (!waiting) return;
    reportWaiting(true);
    return () => {
      reportWaiting(false);
    };
  }, [waiting, reportWaiting]);
}

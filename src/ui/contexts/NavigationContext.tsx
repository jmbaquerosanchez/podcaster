import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigation } from 'react-router';

/**
 * - `changing`: the view has just changed.
 * - `waiting`: the data of the new view have not arrived yet, and the previous one is still on the
 *   screen.
 */
type NavigationStatus = 'idle' | 'changing' | 'waiting';

interface NavigationProviderProps {
  children: ReactNode;
}

/**
 * How long the indicator is shown at least, in milliseconds. When the CDN already has the answer,
 * the change is too fast to be noticed.
 */
const shortestChange = 300;

const NavigationContext = createContext<NavigationStatus | undefined>(
  undefined,
);

/**
 * Knows whether there is a navigation under way. Opening the app is not one: its first view arrives
 * with its data.
 */
export function NavigationProvider({ children }: NavigationProviderProps) {
  // The router gives another object in each navigation, also when going back to the same place.
  const location = useLocation();
  const [settled, setSettled] = useState(location);
  const waiting = useNavigation().state !== 'idle';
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
    <NavigationContext
      value={waiting ? 'waiting' : changing ? 'changing' : 'idle'}
    >
      {children}
    </NavigationContext>
  );
}

export function useNavigationStatus() {
  const status = useContext(NavigationContext);
  if (!status) {
    throw new Error('useNavigationStatus needs a NavigationProvider above it');
  }
  return status;
}

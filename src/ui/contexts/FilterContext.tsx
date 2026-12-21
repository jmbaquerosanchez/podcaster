import { createContext, useContext, useState, type ReactNode } from 'react';

interface Filter {
  text: string;
  setText: (text: string) => void;
}

interface FilterProviderProps {
  children: ReactNode;
}

const FilterContext = createContext<Filter | undefined>(undefined);

/** Keeps the text of the filter while the user visits other views. It is lost on reloading. */
export function FilterProvider({ children }: FilterProviderProps) {
  const [text, setText] = useState('');

  return <FilterContext value={{ text, setText }}>{children}</FilterContext>;
}

export function useFilter() {
  const filter = useContext(FilterContext);
  if (!filter) throw new Error('useFilter needs a FilterProvider above it');
  return filter;
}

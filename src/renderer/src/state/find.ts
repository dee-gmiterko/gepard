import { createContext, use, useEffect, useMemo } from 'react';
import {
  itemHighlight,
  type FindItem,
  type FindMatches,
  type ItemHighlight,
} from '../helpers/findHits';

export interface FindSource {
  items: readonly FindItem[];
}

export interface FindState {
  source: FindSource | null;
  matches: FindMatches;
}

export type RegisterFindSource = (source: FindSource) => () => void;

export const FindContext = createContext<FindState | null>(null);
export const FindRegisterContext = createContext<RegisterFindSource | null>(null);

function useFindRegistry(): FindState {
  const state = use(FindContext);
  if (!state) throw new Error('Find state must be used within <FindProvider>');
  return state;
}

export function useFindSource(): FindSource | null {
  return useFindRegistry().source;
}

export function useFindMatches(): FindMatches {
  return useFindRegistry().matches;
}

export function useRegisterFindSource(source: FindSource | null): void {
  const register = use(FindRegisterContext);
  if (!register) throw new Error('Find state must be used within <FindProvider>');
  useEffect(() => {
    if (!source) return;
    return register(source);
  }, [register, source]);
}

export function useItemHighlight(item: FindItem | null): ItemHighlight | null {
  const matches = useFindMatches();
  return useMemo(() => (item ? itemHighlight(matches, item) : null), [matches, item]);
}

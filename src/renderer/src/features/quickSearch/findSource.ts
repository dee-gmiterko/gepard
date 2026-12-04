import { useEffect, useSyncExternalStore } from 'react';
import type { FindHit, FindItem } from '../../helpers/findHits';

// Views without a code editor publish their message text here so find-in-file can search the data.
export interface FindSource {
  items: readonly FindItem[];
  reveal: (hit: FindHit) => void;
}

let current: FindSource | null = null;
const listeners = new Set<() => void>();

function setSource(source: FindSource | null): void {
  if (current === source) return;
  current = source;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useFindSource(): FindSource | null {
  return useSyncExternalStore(subscribe, () => current);
}

// Unmounting only clears the source if it is still this one.
export function useRegisterFindSource(source: FindSource | null): void {
  useEffect(() => {
    setSource(source);
    return () => {
      if (current === source) setSource(null);
    };
  }, [source]);
}

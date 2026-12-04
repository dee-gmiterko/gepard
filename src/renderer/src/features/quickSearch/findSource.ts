import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { FindItem } from '../../helpers/findHits';

export interface FindSource {
  items: readonly FindItem[];
}

export interface FindHighlight {
  query: string;
  currentId: string | null;
  currentOrdinal: number;
}

export interface ItemHighlight {
  query: string;
  current: number | null;
}

let source: FindSource | null = null;
let highlight: FindHighlight | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useFindSource(): FindSource | null {
  return useSyncExternalStore(subscribe, () => source);
}

// Unmounting only clears the source if it is still this one.
export function useRegisterFindSource(next: FindSource | null): void {
  useEffect(() => {
    source = next;
    notify();
    return () => {
      if (source === next) {
        source = null;
        notify();
      }
    };
  }, [next]);
}

export function setFindHighlight(next: FindHighlight | null): void {
  highlight = next;
  notify();
}

export function useItemHighlight(id: string): ItemHighlight | null {
  const state = useSyncExternalStore(subscribe, () => highlight);
  return useMemo(
    () =>
      state && state.query
        ? { query: state.query, current: state.currentId === id ? state.currentOrdinal : null }
        : null,
    [state, id],
  );
}

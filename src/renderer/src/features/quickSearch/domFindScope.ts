import { useCallback, useRef, useSyncExternalStore } from 'react';

// Non-editor viewers register their root so find-in-file can search it.
let current: HTMLElement | null = null;
const listeners = new Set<() => void>();

function setScope(el: HTMLElement | null): void {
  if (current === el) return;
  current = el;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDomFindScope(): HTMLElement | null {
  return useSyncExternalStore(subscribe, () => current);
}

// Ref callback; unmounting only clears the scope if it is still this element's.
export function useRegisterDomFindScope(): (el: HTMLElement | null) => void {
  const mine = useRef<HTMLElement | null>(null);
  return useCallback((el: HTMLElement | null) => {
    if (el) {
      mine.current = el;
      setScope(el);
    } else {
      if (current === mine.current) setScope(null);
      mine.current = null;
    }
  }, []);
}

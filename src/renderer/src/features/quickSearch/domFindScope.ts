import { useCallback, useSyncExternalStore } from 'react';

// Non-editor viewers (markdown, comments) register their root so find-in-file can search it.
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

export function useRegisterDomFindScope(): (el: HTMLElement | null) => void {
  return useCallback((el: HTMLElement | null) => {
    if (el) setScope(el);
    else setScope(null);
  }, []);
}

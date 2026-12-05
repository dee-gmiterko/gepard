import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { findMatches, noMatches } from '../helpers/findHits';
import { FindContext, FindRegisterContext, type FindSource, type FindState } from './find';
import { useFindState } from './hooks';

export function FindProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [source, setSource] = useState<FindSource | null>(null);
  const { query, index } = useFindState();

  const register = useCallback((registered: FindSource) => {
    setSource(registered);
    return () => setSource((current) => (current === registered ? null : current));
  }, []);

  const matches = useMemo(
    () => (source ? findMatches(source.items, query, index) : noMatches),
    [source, query, index],
  );
  const value = useMemo<FindState>(() => ({ source, matches }), [source, matches]);
  return (
    <FindRegisterContext value={register}>
      <FindContext value={value}>{children}</FindContext>
    </FindRegisterContext>
  );
}

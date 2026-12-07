import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { UiStoreContext } from '../../../../src/state/UiContext';
import { initialUiState } from '../../../../src/state/reducer';
import { createUiStore } from '../../../../src/state/uiStore';
import { useImportOnlyFiles } from '../../../../src/features/content/fileDetail/massActions/useImportOnlyFiles';
import { createFakeIpc } from '../../../support/fakeIpc';

const BASE = 'a'.repeat(40);
const HEAD = 'b'.repeat(40);
const HEAD2 = 'c'.repeat(40);

function setup(): {
  handle: ReturnType<typeof createUiStore>;
  wrapper: ({ children }: { children: ReactNode }) => React.JSX.Element;
  calls: string[];
} {
  const calls: string[] = [];
  const ipc = createFakeIpc({
    'files.importOnly': ({ head }: { head: string }) => {
      calls.push(head);
      return ['a.ts', 'b.ts'];
    },
  });
  window.gepard = { host: 'desktop', ipc: ipc.bridge };
  const handle = createUiStore({
    ...initialUiState,
    projectId: 'p1',
    checkoutHead: { base: BASE, head: HEAD },
  });
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }): React.JSX.Element => (
    <QueryClientProvider client={client}>
      <UiStoreContext.Provider value={handle}>{children}</UiStoreContext.Provider>
    </QueryClientProvider>
  );
  return { handle, wrapper, calls };
}

describe('useImportOnlyFiles', () => {
  it('queries once per target and again only when the head changes', async () => {
    const { handle, wrapper, calls } = setup();
    const { result, rerender } = renderHook(() => useImportOnlyFiles(), { wrapper });

    await waitFor(() => expect([...result.current]).toEqual(['a.ts', 'b.ts']));
    const first = result.current;
    expect(calls).toEqual([HEAD]);

    rerender();
    act(() => handle.dispatch({ type: 'target/path', path: 'c.ts' }));
    act(() => handle.dispatch({ type: 'target/path', path: 'a.ts' }));
    rerender();
    expect(result.current).toBe(first);
    expect(calls).toEqual([HEAD]);

    act(() =>
      handle.dispatch({
        type: 'target/checkoutHeadResult',
        checkoutHead: { base: BASE, head: HEAD2 },
      }),
    );
    await waitFor(() => expect(calls).toEqual([HEAD, HEAD2]));
  });
});

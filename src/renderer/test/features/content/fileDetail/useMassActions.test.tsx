import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import * as massGroups from '../../../../src/helpers/massGroups';
import { UiStoreContext } from '../../../../src/state/UiContext';
import { initialUiState } from '../../../../src/state/reducer';
import { createUiStore } from '../../../../src/state/uiStore';
import { useMassActions } from '../../../../src/features/content/fileDetail/massActions/useMassActions';
import { createFakeIpc } from '../../../support/fakeIpc';

vi.mock('../../../../src/helpers/massGroups', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../../src/helpers/massGroups')>();
  return { ...actual, groupChangedFiles: vi.fn(actual.groupChangedFiles) };
});

const BASE = 'a'.repeat(40);
const HEAD = 'b'.repeat(40);

describe('useMassActions', () => {
  it('groups changed files once per target and looks the current path up', async () => {
    const group = vi.mocked(massGroups.groupChangedFiles);
    group.mockClear();
    const ipc = createFakeIpc({
      'files.changed': () =>
        ['a.ts', 'b.ts', 'c.ts'].map((path) => ({
          path,
          previousPath: null,
          changeType: 'RENAMED' as const,
          additions: 1,
          deletions: 1,
        })),
      'files.importOnly': () => [],
      'files.diff': ({ path }: { path: string }) => ({
        kind: 'text' as const,
        path,
        previousPath: null,
        rows: [],
      }),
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
    const { result, rerender } = renderHook(({ path }: { path: string }) => useMassActions(path), {
      wrapper,
      initialProps: { path: 'a.ts' },
    });
    await waitFor(() => expect(result.current.movedSet).toEqual(['a.ts', 'b.ts', 'c.ts']));
    const calls = group.mock.calls.filter(([files]) => files.length > 0).length;
    expect(calls).toBe(1);

    rerender({ path: 'b.ts' });
    act(() => handle.dispatch({ type: 'target/path', path: 'c.ts' }));
    rerender({ path: 'c.ts' });
    await waitFor(() => expect(result.current.movedSet).toEqual(['c.ts', 'a.ts', 'b.ts']));
    expect(group.mock.calls.filter(([files]) => files.length > 0)).toHaveLength(1);
  });
});

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { invoke } from '../../../../ipc/client';
import { qk } from '../../../../queries/keys';
import { immutable } from '../../../../queries/files';
import { useCheckoutHead, useProjectId } from '../../../../state/hooks';

export function useImportOnlyFiles(): ReadonlySet<string> {
  const checkoutHead = useCheckoutHead();
  const projectId = useProjectId() ?? '';
  const base = checkoutHead?.base ?? '';
  const head = checkoutHead?.head ?? '';
  const { data } = useQuery({
    queryKey: qk.importOnlyFiles(projectId, base, head),
    queryFn: () => invoke('files.importOnly', { projectId, base, head }),
    enabled: Boolean(projectId) && Boolean(base) && Boolean(head),
    ...immutable,
  });
  return useMemo(() => new Set(data), [data]);
}

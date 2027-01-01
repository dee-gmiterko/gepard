import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invoke } from '../ipc/client';
import { useProjectId } from '../state/hooks';
import { qk, type HiddenFilesScope } from './keys';

type ColorModulationTarget = { scope: 'global' } | { scope: 'project'; projectId: string };

function useTarget(scope: HiddenFilesScope): {
  target: ColorModulationTarget;
  key: readonly unknown[];
} {
  const projectId = useProjectId() ?? '';
  return scope === 'global'
    ? { target: { scope }, key: qk.colorModulation(scope, '') }
    : { target: { scope, projectId }, key: qk.colorModulation(scope, projectId) };
}

export function useColorModulation(scope: HiddenFilesScope) {
  const { target, key } = useTarget(scope);
  return useQuery({
    queryKey: key,
    queryFn: () => invoke('colorModulation.get', target),
    enabled: target.scope === 'global' || Boolean(target.projectId),
  });
}

export function useSetColorModulation(scope: HiddenFilesScope) {
  const { target, key } = useTarget(scope);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rules: string[]) => invoke('colorModulation.set', { ...target, rules }),
    onSuccess: (rules) => {
      qc.setQueryData(key, rules);
    },
  });
}

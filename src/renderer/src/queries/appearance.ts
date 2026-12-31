import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AppearanceSettings } from '@gepard/common';
import { invoke } from '../ipc/client';
import { qk } from './keys';

export function useAppearance() {
  return useQuery({ queryKey: qk.appearance(), queryFn: () => invoke('appearance.get') });
}

export function useSetAppearance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<AppearanceSettings>) => invoke('appearance.set', patch),
    onSuccess: (appearance) => qc.setQueryData(qk.appearance(), appearance),
  });
}

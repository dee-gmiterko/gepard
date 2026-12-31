import {
  skipToken,
  useMutation,
  useInfiniteQuery,
  useMutationState,
  useQuery,
  useQueryClient,
  type UseQueryResult,
  keepPreviousData,
} from '@tanstack/react-query';
import { invoke } from '../ipc/client';
import { qk } from './keys';
import {
  useProjectId,
  useTargetCommit,
  useTargetPath,
  useTargetPr,
  useTargeting,
} from '../state/hooks';
import type {
  ChannelInput,
  CheckoutResult,
  MergeMethod,
  PrSummary,
  TargetRef,
} from '@gepard/common';

export function usePrList(search?: string) {
  const projectId = useProjectId() ?? '';
  const commit = useTargetCommit() ?? undefined;
  const paths = useTargetPath();
  const path = paths.length > 0 ? paths : undefined;
  return useQuery({
    queryKey: qk.prs(projectId, search, commit, path),
    queryFn: () => invoke('pr.list', { projectId, search, commit, path }),
    enabled: Boolean(projectId),
  });
}

const GRAPH_PAGE_SIZE = 100;

export function usePrCommits() {
  const paths = useTargetPath();
  return usePrCommitList(useTargetPr(), paths.length > 0 ? paths : undefined);
}

export function usePrCommitList(pr: number | null, path?: string | string[]) {
  const projectId = useProjectId() ?? '';
  return useQuery({
    queryKey: qk.prCommits(projectId, pr ?? NaN, path),
    queryFn: pr === null ? skipToken : () => invoke('pr.commits', { projectId, pr, path }),
    enabled: Boolean(projectId),
  });
}

export function useCommits(search?: string, limit?: number) {
  const targeting = useTargeting();
  const projectId = useProjectId() ?? '';
  const paths = useTargetPath();
  const path = paths.length > 0 ? paths : undefined;
  const usingPr = targeting.pr !== null;
  return useQuery({
    queryKey: qk.commits(projectId, search, path, limit),
    queryFn: () => invoke('commits.list', { projectId, search, path, limit }),
    enabled: !usingPr && Boolean(projectId),
    placeholderData: limit === undefined ? undefined : keepPreviousData,
  });
}

export function useFileCommits(path: string, enabled: boolean) {
  const targeting = useTargeting();
  const projectId = useProjectId() ?? '';
  const pr = targeting.pr;
  const prQuery = usePrCommitList(enabled ? pr : null, path);
  const repoQuery = useQuery({
    queryKey: qk.commits(projectId, undefined, path),
    queryFn: () => invoke('commits.list', { projectId, path }),
    enabled: enabled && pr === null && Boolean(projectId),
  });
  return pr === null ? repoQuery : prQuery;
}

export function useCommitGraph(pr: number | null) {
  const projectId = useProjectId() ?? '';
  return useInfiniteQuery({
    queryKey: qk.commitGraph(projectId, pr),
    queryFn: ({ pageParam }) =>
      invoke('commits.graph', {
        projectId,
        pr: pr ?? undefined,
        offset: pageParam,
        limit: GRAPH_PAGE_SIZE,
      }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: Boolean(projectId),
  });
}

export function useBranches() {
  const projectId = useProjectId() ?? '';
  return useQuery({
    queryKey: qk.branches(projectId),
    queryFn: () => invoke('pr.branches', { projectId }),
    enabled: Boolean(projectId),
  });
}

export function useCreatePr() {
  const projectId = useProjectId() ?? '';
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<ChannelInput<'pr.create'>, 'projectId'>) =>
      invoke('pr.create', { projectId, ...input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.prsAll(projectId) }),
  });
}

export interface CheckoutTarget {
  checkout: (target: TargetRef) => Promise<CheckoutResult>;
  pending: boolean;
}

export function useCheckoutTarget(): CheckoutTarget {
  const projectId = useProjectId() ?? '';
  const qc = useQueryClient();
  const { mutateAsync: checkout } = useMutation({
    mutationKey: qk.checkout(projectId),
    mutationFn: (target: TargetRef) => invoke('pr.checkout', { projectId, target }),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.index(projectId) }),
  });
  const pending =
    useMutationState({ filters: { mutationKey: qk.checkout(projectId), status: 'pending' } })
      .length > 0;
  return { checkout, pending };
}

export function useTargetedPr(): UseQueryResult<PrSummary> {
  return usePrSummary(useTargetPr());
}

export function usePrSummary(pr: number | null): UseQueryResult<PrSummary> {
  const projectId = useProjectId() ?? '';
  return useQuery({
    queryKey: qk.prSummary(projectId, pr ?? NaN),
    queryFn: pr === null ? skipToken : () => invoke('pr.view', { projectId, pr }),
    enabled: Boolean(projectId),
  });
}

export function useAllowedMergeMethods() {
  const projectId = useProjectId() ?? '';
  return useQuery({
    queryKey: qk.mergeMethods(projectId),
    queryFn: () => invoke('pr.mergeMethods', { projectId }),
    enabled: Boolean(projectId),
    staleTime: 5 * 60_000,
  });
}

export function useMergePr() {
  const projectId = useProjectId() ?? '';
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { pr: number; method: MergeMethod }) =>
      invoke('pr.merge', { projectId, ...input }),
    onSettled: (_data, _error, { pr }) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: qk.prsAll(projectId) }),
        qc.invalidateQueries({ queryKey: qk.projectOverview(projectId) }),
        qc.invalidateQueries({ queryKey: qk.pr(projectId, pr) }),
      ]),
  });
}

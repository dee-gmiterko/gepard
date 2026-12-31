import { useMemo } from 'react';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { invoke } from '../ipc/client';
import {
  useCheckoutHead,
  useIsDiffView,
  useLayout,
  useProjectId,
  useTargetPath,
} from '../state/hooks';
import { useCurrentHead } from './projects';
import { useViewed } from './comments';
import { diffRange } from '../helpers/diff';
import { qk } from './keys';
import { isTargeted } from '@gepard/common';
import { buildTree, flattenLeafPaths } from '../helpers/tree';

export const immutable = { staleTime: Infinity, gcTime: 10 * 60 * 1000 } as const;

export function useTree() {
  const projectId = useProjectId() ?? '';
  const sha = useCurrentHead() ?? '';
  return useQuery({
    queryKey: qk.tree(projectId, sha),
    queryFn: () => invoke('trees.get', { projectId, sha }),
    enabled: Boolean(projectId) && Boolean(sha),
    ...immutable,
  });
}

export function useFileContent(sha: string, path: string) {
  const projectId = useProjectId() ?? '';
  return useQuery({
    queryKey: qk.file(projectId, sha, path),
    queryFn: () => invoke('files.content', { projectId, sha, path }),
    enabled: Boolean(projectId) && Boolean(sha) && Boolean(path),
    ...immutable,
  });
}

export function changedFilesQuery(projectId: string, base: string, head: string) {
  return queryOptions({
    queryKey: qk.changedFiles(projectId, base, head),
    queryFn: () => invoke('files.changed', { projectId, base, head }),
    ...immutable,
  });
}

export function useChangedFiles() {
  const checkoutHead = useCheckoutHead();
  const projectId = useProjectId() ?? '';
  const base = checkoutHead?.base ?? '';
  const head = checkoutHead?.head ?? '';
  return useQuery({
    ...changedFilesQuery(projectId, base, head),
    enabled: Boolean(projectId) && Boolean(base) && Boolean(head),
  });
}

export function useFileDiff(path: string) {
  const checkoutHead = useCheckoutHead();
  const projectId = useProjectId() ?? '';
  const { incrementalDiff } = useLayout();
  const { data: viewed } = useViewed();
  const { base, head } = diffRange(
    { base: checkoutHead?.base ?? '', head: checkoutHead?.head ?? '' },
    incrementalDiff,
    viewed?.find((v) => v.path === path)?.viewedSha,
  );
  return useQuery({
    queryKey: qk.fileDiff(projectId, base, head, path),
    queryFn: () => invoke('files.diff', { projectId, base, head, path }),
    enabled: Boolean(projectId) && Boolean(base) && Boolean(head) && Boolean(path),
    ...immutable,
  });
}

export function useTargetedFiles(): string[] {
  const path = useTargetPath();
  const diffMode = useIsDiffView();
  const { data: changed } = useChangedFiles();
  const tree = useTree();

  return useMemo(() => {
    const paths = diffMode
      ? (changed ?? []).map((f) => f.path)
      : path.length > 0
        ? (tree.data ?? [])
        : [];
    return targetedFilePaths(paths, path);
  }, [diffMode, changed, path, tree.data]);
}

export function targetedFilePaths(paths: readonly string[], path: readonly string[]): string[] {
  const scoped = path.length > 0 ? paths.filter((p) => isTargeted(p, path)) : paths;
  return flattenLeafPaths(buildTree(scoped));
}

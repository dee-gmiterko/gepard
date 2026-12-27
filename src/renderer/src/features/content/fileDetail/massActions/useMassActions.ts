import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { invoke } from '../../../../ipc/client';
import { qk } from '../../../../queries/keys';
import { useCheckoutHead, useProjectId } from '../../../../state/hooks';
import { useChangedFiles, useFileDiff } from '../../../../queries/files';
import {
  changeLines,
  changeSignature,
  changeSignatureForRows,
  changedRows,
  isReplacement,
  matchesSimilar,
  similarMatcher,
} from '../../../../helpers/diff';
import { groupChangedFiles, groupWith } from '../../../../helpers/massGroups';
import { useImportOnlyFiles } from './useImportOnlyFiles';
import type { LineSymbol } from '@gepard/common';

const MAX_SYMBOL_LINES = 60;

export interface MassActions {
  sameSet?: string[];
  similarSet?: string[];
  deletedSet?: string[];
  removedSet?: string[];
  movedSet?: string[];
  importOnlySet?: string[];
  replacementSet?: string[];
}

export function useMassActions(path: string | null): MassActions {
  const checkoutHead = useCheckoutHead();
  const projectId = useProjectId() ?? '';
  const base = checkoutHead?.base ?? '';
  const head = checkoutHead?.head ?? '';
  const diff = useFileDiff(path ?? '');
  const changed = useChangedFiles();
  const importOnly = useImportOnlyFiles();
  const groups = useMemo(() => groupChangedFiles(changed.data ?? []), [changed.data]);

  const rows = useMemo(
    () => (diff.data?.kind === 'text' ? changedRows(diff.data.rows) : []),
    [diff.data],
  );
  const lines = useMemo(() => changeLines(rows), [rows]);

  const candidatePaths = useMemo(() => {
    const self = path === null ? undefined : changed.data?.find((f) => f.path === path);
    if (!self || lines.length === 0) return [];
    return (changed.data ?? [])
      .filter(
        (f) => f.path !== path && f.additions === self.additions && f.deletions === self.deletions,
      )
      .map((f) => f.path);
  }, [changed.data, path, lines.length]);

  const candidateLines = useQueries({
    queries: candidatePaths.map((p) => ({
      queryKey: qk.fileDiff(projectId, base, head, p),
      queryFn: () => invoke('files.diff', { projectId, base, head, path: p }),
      staleTime: Infinity,
    })),
    combine: (results) =>
      results.map((r) => {
        if (r.data?.kind !== 'text') return null;
        return {
          lines: changeLines(r.data.rows),
          signature: changeSignatureForRows(r.data.rows),
          replacement: isReplacement(r.data.rows),
        };
      }),
  });

  const symbolLines = lines.length <= MAX_SYMBOL_LINES ? rows : [];
  const symbolsPerLine = useQueries({
    queries: symbolLines.map((r) => ({
      queryKey: [...qk.file(projectId, head, path ?? ''), 'lineSymbols', r.newLine] as const,
      queryFn: () =>
        invoke('symbols.line', { projectId, sha: head, path: path ?? '', line: r.newLine ?? 1 }),
      enabled: r.kind === 'add' && r.newLine !== null && Boolean(projectId) && Boolean(head),
      staleTime: Infinity,
    })),
    combine: (results) => ({
      ready: results.every((r) => !r.isPending || r.fetchStatus === 'idle'),
      symbols: results.map((r): LineSymbol[] => r.data?.symbols ?? []),
    }),
  });

  return useMemo(() => {
    if (path === null)
      return {
        sameSet: undefined,
        similarSet: undefined,
        deletedSet: undefined,
        removedSet: undefined,
        movedSet: undefined,
        importOnlySet: undefined,
        replacementSet: undefined,
      };
    const signature =
      diff.data?.kind === 'text' ? changeSignatureForRows(diff.data.rows) : changeSignature(lines);
    const same: string[] = [];
    const rest: { path: string; lines: string[] }[] = [];
    const replacements: string[] = [];
    candidatePaths.forEach((p, i) => {
      const other = candidateLines[i];
      if (!other) return;
      if (other.signature === signature) same.push(p);
      else rest.push({ path: p, lines: other.lines });
      if (other.replacement) replacements.push(p);
    });
    const matcher =
      symbolsPerLine.ready && symbolLines.length === lines.length
        ? similarMatcher(lines, symbolsPerLine.symbols)
        : null;
    const similar = matcher
      ? rest.filter((c) => matchesSimilar(matcher, c.lines)).map((c) => c.path)
      : [];
    const replacementSet =
      (diff.data?.kind === 'text' ? isReplacement(diff.data.rows) : false) &&
      replacements.length > 0
        ? [path, ...replacements]
        : undefined;
    return {
      importOnlySet: groupWith(importOnly, path),
      movedSet: groupWith(groups.moved, path),
      removedSet: groupWith(groups.removed, path),
      deletedSet: groupWith(groups.deleted, path),
      sameSet: same.length > 0 ? [path, ...same] : undefined,
      similarSet: similar.length > 0 ? [path, ...similar] : undefined,
      replacementSet,
    };
  }, [
    path,
    diff.data,
    groups,
    lines,
    candidatePaths,
    candidateLines,
    symbolsPerLine,
    symbolLines.length,
    importOnly,
  ]);
}

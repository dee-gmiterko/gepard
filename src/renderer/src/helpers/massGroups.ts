import type { ChangedFile } from '@gepard/common';

export interface ChangedFileGroups {
  deleted: ReadonlySet<string>;
  removed: ReadonlySet<string>;
  moved: ReadonlySet<string>;
}

export function groupChangedFiles(files: readonly ChangedFile[]): ChangedFileGroups {
  const pick = (test: (f: ChangedFile) => boolean): Set<string> =>
    new Set(files.filter(test).map((f) => f.path));
  return {
    deleted: pick((f) => f.changeType === 'DELETED'),
    removed: pick((f) => f.additions === 0 && f.deletions > 0),
    moved: pick((f) => f.changeType === 'RENAMED'),
  };
}

export function groupWith(group: ReadonlySet<string>, path: string): string[] | undefined {
  if (!group.has(path) || group.size < 2) return undefined;
  return [path, ...[...group].filter((p) => p !== path)];
}

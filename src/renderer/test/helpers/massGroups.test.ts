import { describe, expect, it } from 'vitest';
import type { ChangedFile } from '@gepard/common';
import { groupChangedFiles, groupWith } from '../../src/helpers/massGroups';

function file(path: string, over: Partial<ChangedFile>): ChangedFile {
  return { path, previousPath: null, changeType: 'MODIFIED', additions: 1, deletions: 1, ...over };
}

describe('groupChangedFiles', () => {
  const groups = groupChangedFiles([
    file('a', { changeType: 'DELETED', additions: 0, deletions: 3 }),
    file('b', { changeType: 'DELETED', additions: 0, deletions: 1 }),
    file('c', { additions: 0, deletions: 2 }),
    file('d', { changeType: 'RENAMED' }),
    file('e', { changeType: 'RENAMED' }),
    file('f', {}),
  ]);

  it('groups deleted, removal-only and renamed files', () => {
    expect([...groups.deleted]).toEqual(['a', 'b']);
    expect([...groups.removed]).toEqual(['a', 'b', 'c']);
    expect([...groups.moved]).toEqual(['d', 'e']);
  });

  it('puts the current path first and needs another member', () => {
    expect(groupWith(groups.removed, 'b')).toEqual(['b', 'a', 'c']);
    expect(groupWith(groups.moved, 'f')).toBeUndefined();
    expect(groupWith(new Set(['x']), 'x')).toBeUndefined();
  });
});

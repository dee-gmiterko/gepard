import { describe, expect, it } from 'vitest';
import { targetedFilePaths } from '../../src/queries/files';

describe('targetedFilePaths', () => {
  const files = ['src/a.ts', 'src/nested/b.ts', 'docs/readme.md', 'other.txt'];

  it('includes files matching any targeted pattern', () => {
    expect(targetedFilePaths(files, ['src/*.ts', 'docs/**'])).toEqual([
      'docs/readme.md',
      'src/a.ts',
    ]);
  });

  it('leaves the full file list available without path targets', () => {
    expect(targetedFilePaths(files, []).sort()).toEqual([...files].sort());
  });
});

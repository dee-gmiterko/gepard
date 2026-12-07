import { describe, expect, it } from 'vitest';
import { stepCommit } from '../../src/helpers/commitStep';

const commits = [{ oid: 'c' }, { oid: 'b' }, { oid: 'a' }];

describe('stepCommit', () => {
  it('jumps to the last commit going older and the first going newer when none is selected', () => {
    expect(stepCommit(commits, null, 'older')).toEqual({ oid: 'a' });
    expect(stepCommit(commits, null, 'newer')).toEqual({ oid: 'c' });
  });

  it('moves to the neighbour of the selected commit', () => {
    expect(stepCommit(commits, 'b', 'older')).toEqual({ oid: 'a' });
    expect(stepCommit(commits, 'b', 'newer')).toEqual({ oid: 'c' });
  });

  it('returns null at either end, for an unknown selection and for no commits', () => {
    expect(stepCommit(commits, 'a', 'older')).toBeNull();
    expect(stepCommit(commits, 'c', 'newer')).toBeNull();
    expect(stepCommit(commits, 'x', 'older')).toBeNull();
    expect(stepCommit([], null, 'older')).toBeNull();
  });
});

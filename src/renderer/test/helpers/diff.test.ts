import { describe, expect, it } from 'vitest';
import type { DiffRow } from '@gepard/common';
import {
  buildDiffDoc,
  changeLines,
  changeSignature,
  changeSignatureForRows,
  diffRange,
  findDiffDocLine,
  fullFileDiffMarks,
  isReplacement,
  matchesSimilar,
  similarMatcher,
  type ChangeRow,
} from '../../src/helpers/diff';

const infos = [
  { oldLine: 1, newLine: 1 },
  { oldLine: 10, newLine: null },
  { oldLine: null, newLine: 20 },
  { oldLine: 3, newLine: 3 },
];

describe('diffRange', () => {
  const full = { base: 'b'.repeat(40), head: 'h'.repeat(40) };
  const viewedSha = 'v'.repeat(40);

  it('keeps the full range while incremental is off', () => {
    expect(diffRange(full, false, viewedSha)).toBe(full);
  });

  it('starts from the last viewed commit when incremental is on', () => {
    expect(diffRange(full, true, viewedSha)).toEqual({ base: viewedSha, head: full.head });
  });

  it('falls back to the full range for a file without a recorded commit', () => {
    expect(diffRange(full, true, null)).toBe(full);
    expect(diffRange(full, true, undefined)).toBe(full);
  });
});

describe('findDiffDocLine', () => {
  it('finds the doc line for an added (RIGHT-only) line number', () => {
    expect(findDiffDocLine(infos, 20, 'RIGHT')).toBe(3);
  });

  it('finds the doc line for a deleted (LEFT-only) line number', () => {
    expect(findDiffDocLine(infos, 10, 'LEFT')).toBe(2);
  });

  it('finds a context line the same way on either side', () => {
    expect(findDiffDocLine(infos, 3, 'LEFT')).toBe(4);
    expect(findDiffDocLine(infos, 3, 'RIGHT')).toBe(4);
  });

  it('returns null when the line does not exist on the requested side', () => {
    expect(findDiffDocLine(infos, 10, 'RIGHT')).toBeNull();
    expect(findDiffDocLine(infos, 20, 'LEFT')).toBeNull();
    expect(findDiffDocLine(infos, 99, 'RIGHT')).toBeNull();
  });
});

const add = (text: string): ChangeRow => ({ kind: 'add', oldLine: null, newLine: 1, text });
const del = (text: string): ChangeRow => ({ kind: 'delete', oldLine: 1, newLine: null, text });
const ctx = (text: string): ChangeRow => ({ kind: 'context', oldLine: 1, newLine: 1, text });

describe('changeLines', () => {
  it('keeps only added and deleted rows, trimmed and prefixed', () => {
    expect(changeLines([ctx('x'), del('  old()'), add('  new()'), { ...ctx('hunk') }])).toEqual([
      '-old()',
      '+new()',
    ]);
  });

  it('builds an order-sensitive signature', () => {
    expect(changeSignature(['-a', '+b'])).not.toBe(changeSignature(['+b', '-a']));
  });

  it('ignores unchanged text around replacements', () => {
    expect(changeSignature(['-before.Foo.after', '+before.Bar.after'])).toBe('-Foo\n+Bar');
  });

  it('normalizes each hunk independently', () => {
    const hunk: DiffRow = { kind: 'hunk', oldLine: null, newLine: null, text: '@@' };
    const rows = (removed: string, added: string): DiffRow[] => [
      hunk,
      del(removed),
      add(added),
    ];
    expect(changeSignatureForRows(rows('before.Foo.after', 'before.Bar.after'))).toBe(
      changeSignatureForRows(rows('before.Baz.after', 'before.Qux.after')),
    );
    expect(
      changeSignatureForRows([
        ...rows('a.old', 'a.new'),
        hunk,
        del('b.old'),
        add('b.new'),
      ]),
    ).not.toBe(
      changeSignatureForRows([
        ...rows('a.old', 'a.new'),
        hunk,
        del('b.old'),
        add('c.new'),
      ]),
    );
  });
});

describe('isReplacement', () => {
  it('requires equal add and delete counts in every hunk', () => {
    const hunk: DiffRow = { kind: 'hunk', oldLine: null, newLine: null, text: '@@' };
    expect(
      isReplacement([
        hunk,
        del('old'),
        add('new'),
      ]),
    ).toBe(true);
    expect(
      isReplacement([
        hunk,
        del('old'),
        add('one'),
        add('two'),
      ]),
    ).toBe(false);
    expect(
      isReplacement([hunk, del('old'), add('new'), hunk, del('old'), add('new'), add('extra')]),
    ).toBe(false);
  });
});

describe('similarMatcher', () => {
  const lines = ['-foo.run(foo)', '+bar(foo, x)'];
  const symbols = [
    [
      { name: 'foo', kind: 'variable' as const },
      { name: 'run', kind: 'method' as const },
    ],
    [
      { name: 'bar', kind: 'function' as const },
      { name: 'foo', kind: 'variable' as const },
      { name: 'x', kind: 'variable' as const },
    ],
  ];

  it('treats equal symbols as the same placeholder and keeps functions literal', () => {
    const matcher = similarMatcher(lines, symbols);
    if (!matcher) throw new Error('expected a matcher');
    expect(matchesSimilar(matcher, ['-baz.run(baz)', '+bar(baz, y)'])).toBe(true);
    expect(matchesSimilar(matcher, ['-baz.run(qux)', '+bar(baz, y)'])).toBe(false);
    expect(matchesSimilar(matcher, ['-baz.run(baz)', '+other(baz, y)'])).toBe(false);
  });

  it('returns null when no symbol is replaceable', () => {
    expect(similarMatcher(['+run()'], [[{ name: 'run', kind: 'function' as const }]])).toBeNull();
  });
});

describe('fullFileDiffMarks', () => {
  const hunk = (text: string): DiffRow => ({ kind: 'hunk', oldLine: null, newLine: null, text });
  const ctx = (oldLine: number, newLine: number): DiffRow => ({
    kind: 'context',
    oldLine,
    newLine,
    text: 'c',
  });
  const add = (newLine: number): DiffRow => ({ kind: 'add', oldLine: null, newLine, text: 'a' });
  const del = (oldLine: number, text: string): DiffRow => ({
    kind: 'delete',
    oldLine,
    newLine: null,
    text,
  });

  it('marks added lines by their new line number', () => {
    const marks = fullFileDiffMarks([hunk('@@'), ctx(1, 1), add(2), add(3), ctx(2, 4)]);
    expect([...marks.addedLines]).toEqual([2, 3]);
    expect(marks.deletedBefore.size).toBe(0);
  });

  it('places deleted lines before the new line that follows them', () => {
    const marks = fullFileDiffMarks([hunk('@@'), ctx(1, 1), del(2, 'x'), del(3, 'y'), add(2)]);
    expect(marks.deletedBefore.get(2)).toEqual(['x', 'y']);
  });

  it('places deletions at the end of a hunk after its last new line', () => {
    const marks = fullFileDiffMarks([
      hunk('@@'),
      ctx(1, 1),
      del(2, 'x'),
      hunk('@@'),
      ctx(9, 8),
      del(10, 'z'),
    ]);
    expect(marks.deletedBefore.get(2)).toEqual(['x']);
    expect(marks.deletedBefore.get(9)).toEqual(['z']);
  });
});

describe('buildDiffDoc', () => {
  it('builds one doc line and one info per row', () => {
    const rows: DiffRow[] = [
      { kind: 'hunk', text: '@@', oldLine: null, newLine: null },
      { kind: 'add', text: 'a', oldLine: null, newLine: 1 },
    ];
    const { doc, infos } = buildDiffDoc(rows);
    expect(doc.toString()).toBe('@@\na');
    expect(infos).toEqual([
      { kind: 'hunk', oldLine: null, newLine: null },
      { kind: 'add', oldLine: null, newLine: 1 },
    ]);
  });

  it('yields a single empty line for no rows', () => {
    const { doc, infos } = buildDiffDoc([]);
    expect(doc.lines).toBe(1);
    expect(infos).toEqual([]);
  });
});

import { Text } from '@codemirror/state';
import type { DiffRow, DiffSide, LineSymbol } from '@gepard/common';
import { escapeRegExp } from './string';

export interface DiffLineInfo {
  kind: DiffRow['kind'];
  oldLine: number | null;
  newLine: number | null;
}

export function buildDiffDoc(rows: readonly DiffRow[]): { doc: Text; infos: DiffLineInfo[] } {
  const lines = rows.length > 0 ? rows.map((r) => r.text) : [''];
  const doc = Text.of(lines);
  const infos: DiffLineInfo[] = rows.map((r) => ({
    kind: r.kind,
    oldLine: r.oldLine,
    newLine: r.newLine,
  }));
  return { doc, infos };
}

export function findDiffDocLine(
  infos: readonly { oldLine: number | null; newLine: number | null }[],
  line: number,
  side: DiffSide,
): number | null {
  const key = side === 'LEFT' ? 'oldLine' : 'newLine';
  const i = infos.findIndex((info) => info[key] === line);
  return i === -1 ? null : i + 1;
}

export function newLineOfDocLine(
  infos: readonly { newLine: number | null }[],
  docLine: number,
): number | null {
  return infos[docLine - 1]?.newLine ?? null;
}

export interface DiffRange {
  base: string;
  head: string;
}

export function diffRange(
  full: DiffRange,
  incremental: boolean,
  viewedSha: string | null | undefined,
): DiffRange {
  if (!incremental || !viewedSha) return full;
  return { base: viewedSha, head: full.head };
}

export function deletedLineDocLines(rows: readonly DiffRow[]): Map<number, number> {
  const docLines = new Map<number, number>();
  let pending: number[] = [];
  let lastNew: number | null = null;

  function flush(anchor: number): void {
    for (const oldLine of pending) docLines.set(oldLine, Math.max(anchor - 1, 1));
    pending = [];
  }

  for (const row of rows) {
    if (row.kind === 'hunk') {
      flush((lastNew ?? 0) + 1);
      lastNew = null;
    } else if (row.kind === 'delete') {
      if (row.oldLine !== null) pending.push(row.oldLine);
    } else if (row.newLine !== null) {
      flush(row.newLine);
      lastNew = row.newLine;
    }
  }
  flush((lastNew ?? 0) + 1);
  return docLines;
}

export type ChangeRow = Pick<DiffRow, 'kind' | 'oldLine' | 'newLine' | 'text'>;
type NamedSymbol = Pick<LineSymbol, 'name' | 'kind'>;

const KEPT_KINDS: ReadonlySet<string> = new Set(['function', 'method']);

export function changedRows(rows: readonly ChangeRow[]): ChangeRow[] {
  return rows.filter((r) => r.kind === 'add' || r.kind === 'delete');
}

export function changeLines(rows: readonly ChangeRow[]): string[] {
  return changedRows(rows).map((r) => `${r.kind === 'add' ? '+' : '-'}${r.text.trim()}`);
}

export function isReplacement(rows: readonly ChangeRow[]): boolean {
  let additions = 0;
  let deletions = 0;
  let hunkAdditions = 0;
  let hunkDeletions = 0;
  let hunks = 0;
  let sawChange = false;

  for (const row of rows) {
    if (row.kind === 'hunk') {
      if (sawChange) {
        if (hunkAdditions !== hunkDeletions) return false;
        hunks++;
      }
      hunkAdditions = 0;
      hunkDeletions = 0;
      sawChange = false;
    } else if (row.kind === 'add') {
      additions++;
      hunkAdditions++;
      sawChange = true;
    } else if (row.kind === 'delete') {
      deletions++;
      hunkDeletions++;
      sawChange = true;
    }
  }
  if (sawChange) {
    if (hunkAdditions !== hunkDeletions) return false;
    hunks++;
  }
  return hunks > 0 && additions > 0 && additions === deletions;
}

interface ChangedLine {
  kind: '-' | '+';
  text: string;
  sourceIndex: number;
}

function normalizedChangeLines(lines: readonly string[]): ChangedLine[] {
  const out: ChangedLine[] = [];
  let i = 0;
  while (i < lines.length) {
    const kind = lines[i]?.[0];
    if (kind !== '+' && kind !== '-') {
      i++;
      continue;
    }
    const block: { line: string; sourceIndex: number }[] = [];
    while (i < lines.length && (lines[i][0] === '+' || lines[i][0] === '-')) {
      block.push({ line: lines[i], sourceIndex: i });
      i++;
    }
    const removed = block.filter(({ line }) => line[0] === '-').map(({ line }) => line.slice(1));
    const added = block.filter(({ line }) => line[0] === '+').map(({ line }) => line.slice(1));
    const pairs = Math.max(removed.length, added.length);
    const changed = Array.from({ length: pairs }, (_, pair) => {
      const oldText = removed[pair];
      const newText = added[pair];
      if (oldText === undefined || newText === undefined) return { oldText, newText };
      let prefix = 0;
      while (
        prefix < oldText.length &&
        prefix < newText.length &&
        oldText[prefix] === newText[prefix]
      )
        prefix++;
      let suffix = 0;
      while (
        suffix < oldText.length - prefix &&
        suffix < newText.length - prefix &&
        oldText[oldText.length - 1 - suffix] === newText[newText.length - 1 - suffix]
      )
        suffix++;
      return {
        oldText: suffix === 0 ? oldText.slice(prefix) : oldText.slice(prefix, -suffix),
        newText: suffix === 0 ? newText.slice(prefix) : newText.slice(prefix, -suffix),
      };
    });
    let removedIndex = 0;
    let addedIndex = 0;
    for (const { line, sourceIndex } of block) {
      if (line[0] === '-') {
        const text = changed[removedIndex]?.oldText;
        removedIndex++;
        if (text) out.push({ kind: '-', text, sourceIndex });
      } else {
        const text = changed[addedIndex]?.newText;
        addedIndex++;
        if (text) out.push({ kind: '+', text, sourceIndex });
      }
    }
  }
  return out;
}

export function changeSignature(lines: readonly string[]): string {
  return normalizedChangeLines(lines)
    .map(({ kind, text }) => `${kind}${text}`)
    .join('\n');
}

export function changeSignatureForRows(rows: readonly ChangeRow[]): string {
  const hunks: string[][] = [];
  let current: string[] = [];
  let sawHunk = false;
  for (const row of rows) {
    if (row.kind === 'hunk') {
      sawHunk = true;
      if (current.length > 0) hunks.push(current);
      current = [];
    } else if (row.kind === 'add' || row.kind === 'delete') {
      current.push(`${row.kind === 'add' ? '+' : '-'}${row.text.trim()}`);
    }
  }
  if (current.length > 0) hunks.push(current);
  if (!sawHunk) return changeSignature(changeLines(rows));
  return hunks.map(changeSignature).filter(Boolean).join('\n');
}

export function similarMatcher(
  lines: readonly string[],
  symbolsPerLine: readonly (readonly NamedSymbol[])[],
): RegExp | null {
  const normalizedLines = normalizedChangeLines(lines);
  const names = new Set<string>();
  for (const symbols of symbolsPerLine) {
    for (const s of symbols) {
      if (!KEPT_KINDS.has(s.kind) && /^\w+$/.test(s.name)) names.add(s.name);
    }
  }
  if (names.size === 0) return null;
  const alternation = [...names]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|');
  const token = new RegExp(`(?<!\\w)(?:${alternation})(?!\\w)`, 'g');
  const groups = new Map<string, number>();
  const parts = normalizedLines.map(({ kind, text, sourceIndex }) => {
    const present = new Set(
      symbolsPerLine[sourceIndex]?.filter((s) => !KEPT_KINDS.has(s.kind)).map((s) => s.name),
    );
    let out = '';
    let last = 0;
    for (const m of text.matchAll(token)) {
      if (!present.has(m[0])) continue;
      const group = groups.get(m[0]);
      if (group === undefined) groups.set(m[0], groups.size + 1);
      out +=
        escapeRegExp(text.slice(last, m.index)) +
        (group === undefined ? '(\\w+)' : `(?:\\${group})`);
      last = m.index + m[0].length;
    }
    return `${escapeRegExp(kind)}${out}${escapeRegExp(text.slice(last))}`;
  });
  return groups.size === 0 ? null : new RegExp(`^${parts.join('\n')}$`);
}

export function matchesSimilar(matcher: RegExp, lines: readonly string[]): boolean {
  return matcher.test(changeSignature(lines));
}

export interface FullFileDiffMarks {
  addedLines: ReadonlySet<number>;
  deletedBefore: ReadonlyMap<number, readonly string[]>;
}

export function fullFileDiffMarks(rows: readonly DiffRow[]): FullFileDiffMarks {
  const addedLines = new Set<number>();
  const deletedBefore = new Map<number, string[]>();
  let pending: string[] = [];
  let lastNew: number | null = null;

  function flush(anchor: number): void {
    if (pending.length === 0) return;
    deletedBefore.set(anchor, [...(deletedBefore.get(anchor) ?? []), ...pending]);
    pending = [];
  }

  for (const row of rows) {
    if (row.kind === 'hunk') {
      flush((lastNew ?? 0) + 1);
      lastNew = null;
    } else if (row.kind === 'delete') {
      pending.push(row.text);
    } else if (row.newLine !== null) {
      flush(row.newLine);
      if (row.kind === 'add') addedLines.add(row.newLine);
      lastNew = row.newLine;
    }
  }
  flush((lastNew ?? 0) + 1);
  return { addedLines, deletedBefore };
}

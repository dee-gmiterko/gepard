import { foldCase, nonOverlappingOffsets, type TextMatch } from './match';

export class FindItem {
  constructor(readonly text: string) {}
}

export interface FindHit extends TextMatch {
  item: FindItem;
}

export interface FindMatches {
  hits: readonly FindHit[];
  position: number;
  current: FindHit | null;
}

export interface ItemHighlight {
  ranges: readonly TextMatch[];
  current: number | null;
}

export const noMatches: FindMatches = { hits: [], position: -1, current: null };

export function findHits(items: readonly FindItem[], query: string): FindHit[] {
  if (query.length === 0) return [];
  const hits: FindHit[] = [];
  for (const item of items) {
    for (const from of nonOverlappingOffsets(item.text, query, foldCase(item.text))) {
      hits.push({ item, from, to: from + query.length });
    }
  }
  return hits;
}

export function stepIndex(index: number, count: number, direction: 1 | -1): number {
  return count === 0 ? 0 : (index + direction + count) % count;
}

export function clampPosition(index: number, count: number): number {
  return count === 0 ? -1 : Math.min(index, count - 1);
}

export function findMatches(items: readonly FindItem[], query: string, index: number): FindMatches {
  const hits = findHits(items, query);
  const position = clampPosition(index, hits.length);
  return { hits, position, current: position === -1 ? null : hits[position] };
}

export function itemHighlight(matches: FindMatches, item: FindItem): ItemHighlight | null {
  const ranges = matches.hits.filter((hit) => hit.item === item);
  if (ranges.length === 0) return null;
  const current = matches.current ? ranges.indexOf(matches.current) : -1;
  return { ranges, current: current === -1 ? null : current };
}

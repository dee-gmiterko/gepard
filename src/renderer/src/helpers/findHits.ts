import { foldCase, matchOffsets } from './match';

export interface FindItem {
  id: string;
  text: string;
}

export interface FindHit {
  id: string;
  from: number;
  to: number;
}

export function findHits(items: readonly FindItem[], query: string): FindHit[] {
  if (query.length === 0) return [];
  const hits: FindHit[] = [];
  for (const { id, text } of items) {
    for (const from of matchOffsets(text, query, foldCase(text))) {
      hits.push({ id, from, to: from + query.length });
    }
  }
  return hits;
}

export function stepIndex(index: number, count: number, direction: 1 | -1): number {
  return count === 0 ? 0 : (index + direction + count) % count;
}

export function hitOrdinal(hits: readonly FindHit[], hit: FindHit): number {
  return hits.filter((h) => h.id === hit.id && h.from < hit.from).length;
}

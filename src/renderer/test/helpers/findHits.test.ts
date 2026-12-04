import { describe, expect, it } from 'vitest';
import { findHits, hitOrdinal, stepIndex } from '../../src/helpers/findHits';

const items = [
  { id: 'a', text: 'Hello world\nsay hello' },
  { id: 'b', text: 'nothing here' },
  { id: 'c', text: 'HELLO' },
];

describe('findHits', () => {
  it('finds case-insensitive matches across items in order', () => {
    expect(findHits(items, 'hello')).toEqual([
      { id: 'a', from: 0, to: 5 },
      { id: 'a', from: 16, to: 21 },
      { id: 'c', from: 0, to: 5 },
    ]);
  });

  it('returns nothing for an empty query or no occurrence', () => {
    expect(findHits(items, '')).toEqual([]);
    expect(findHits(items, 'zzz')).toEqual([]);
  });
});

describe('stepIndex', () => {
  it('wraps around at both ends', () => {
    expect(stepIndex(2, 3, 1)).toBe(0);
    expect(stepIndex(0, 3, -1)).toBe(2);
    expect(stepIndex(0, 0, 1)).toBe(0);
  });
});

describe('hitOrdinal', () => {
  it('numbers a hit among the hits of its own item', () => {
    const hits = findHits(items, 'hello');
    expect(hits.map((hit) => hitOrdinal(hits, hit))).toEqual([0, 1, 0]);
  });
});

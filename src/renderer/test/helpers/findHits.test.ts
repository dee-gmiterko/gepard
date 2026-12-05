import { describe, expect, it } from 'vitest';
import {
  FindItem,
  findHits,
  findMatches,
  itemHighlight,
  stepIndex,
} from '../../src/helpers/findHits';

const a = new FindItem('Hello world\nsay hello');
const b = new FindItem('nothing here');
const c = new FindItem('HELLO');
const items = [a, b, c];

describe('findHits', () => {
  it('finds case-insensitive matches across items in order', () => {
    expect(findHits(items, 'hello')).toEqual([
      { item: a, from: 0, to: 5 },
      { item: a, from: 16, to: 21 },
      { item: c, from: 0, to: 5 },
    ]);
  });

  it('returns nothing for an empty query or no occurrence', () => {
    expect(findHits(items, '')).toEqual([]);
    expect(findHits(items, 'zzz')).toEqual([]);
  });

  it('does not count overlapping occurrences', () => {
    expect(findHits([new FindItem('aaaa')], 'aa')).toHaveLength(2);
  });
});

describe('stepIndex', () => {
  it('wraps around at both ends', () => {
    expect(stepIndex(2, 3, 1)).toBe(0);
    expect(stepIndex(0, 3, -1)).toBe(2);
    expect(stepIndex(0, 0, 1)).toBe(0);
  });
});

describe('itemHighlight', () => {
  it('lists the ranges of an item and the current one within them', () => {
    const matches = findMatches(items, 'hello', 1);
    expect(itemHighlight(matches, a)).toEqual({
      ranges: [
        { item: a, from: 0, to: 5 },
        { item: a, from: 16, to: 21 },
      ],
      current: 1,
    });
    expect(itemHighlight(matches, c)?.current).toBeNull();
    expect(itemHighlight(matches, b)).toBeNull();
  });
});

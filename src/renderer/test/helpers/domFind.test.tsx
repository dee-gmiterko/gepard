import { describe, expect, it } from 'vitest';
import { findDomRanges } from '../../src/helpers/domFind';

function root(html: string): HTMLElement {
  const el = document.createElement('div');
  el.innerHTML = html;
  document.body.append(el);
  return el;
}

describe('findDomRanges', () => {
  it('finds case-insensitive matches across elements', () => {
    const el = root('<p>Hello world</p><p>say <b>HELLO</b> again</p>');
    expect(findDomRanges(el, 'hello').map((r) => r.toString())).toEqual(['Hello', 'HELLO']);
  });

  it('returns nothing for an empty query and skips hidden text', () => {
    const el = root('<p>abc</p><style>abc{}</style>');
    expect(findDomRanges(el, '')).toEqual([]);
    expect(findDomRanges(el, 'abc')).toHaveLength(1);
  });
});

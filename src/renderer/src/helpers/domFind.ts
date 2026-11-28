import { foldCase, matchOffsets } from './match';

// Finds every occurrence of the query in the rendered text under root, as DOM ranges.
// Matches never span text nodes, so a hit split across inline markup is not found.
export function findDomRanges(root: HTMLElement, query: string): Range[] {
  if (query.length === 0) return [];
  const ranges: Range[] = [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? '';
    if (text.length === 0 || isHidden(node.parentElement)) continue;
    for (const from of matchOffsets(text, query, foldCase(text))) {
      const range = root.ownerDocument.createRange();
      range.setStart(node, from);
      range.setEnd(node, from + query.length);
      ranges.push(range);
    }
  }
  return ranges;
}

function isHidden(el: Element | null): boolean {
  return el !== null && el.closest('script, style, textarea, [hidden]') !== null;
}

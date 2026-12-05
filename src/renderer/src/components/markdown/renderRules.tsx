import { RuleType, type MarkdownToJSX } from 'markdown-to-jsx/react';
import { MermaidBlock } from './MermaidBlock';
import type { MarkdownHighlight } from './Markdown';

export const FIND_CURRENT_ATTRIBUTE = 'data-find-current';

type RenderRule = NonNullable<MarkdownToJSX.Options['renderRule']>;

export const renderRule: RenderRule = (next, node, _render, state) => {
  if (node.type === RuleType.codeBlock && node.lang?.trim().toLowerCase() === 'mermaid') {
    return <MermaidBlock key={state.key} source={node.text} />;
  }
  return next();
};

// Wraps query occurrences in rendered text nodes, numbered in render order to match the data hits.
export function highlightRule(
  { ranges, current }: MarkdownHighlight,
  offsets: WeakMap<object, number>,
): RenderRule {
  return (next, node, render, state) => {
    if (node.type !== RuleType.text) return renderRule(next, node, render, state);
    const start = offsets.get(node);
    if (start === undefined) return next();
    const text = node.text;
    const end = start + text.length;
    const parts: React.ReactNode[] = [];
    let at = 0;
    ranges.forEach((range, i) => {
      if (range.from < start || range.to > end) return;
      const from = range.from - start;
      const to = range.to - start;
      parts.push(text.slice(at, from));
      parts.push(
        <mark key={from} {...(i === current ? { [FIND_CURRENT_ATTRIBUTE]: '' } : {})}>
          {text.slice(from, to)}
        </mark>,
      );
      at = to;
    });
    if (parts.length === 0) return next();
    parts.push(text.slice(at));
    return <span key={state.key}>{parts}</span>;
  };
}

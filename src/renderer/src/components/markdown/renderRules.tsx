import { RuleType, type MarkdownToJSX } from 'markdown-to-jsx/react';
import { foldCase, matchOffsets } from '../../helpers/match';
import { MermaidBlock } from './MermaidBlock';
import type { MarkdownHighlight } from './Markdown';

type RenderRule = NonNullable<MarkdownToJSX.Options['renderRule']>;

export const renderRule: RenderRule = (next, node, _render, state) => {
  if (node.type === RuleType.codeBlock && node.lang?.trim().toLowerCase() === 'mermaid') {
    return <MermaidBlock key={state.key} source={node.text} />;
  }
  return next();
};

// Wraps query occurrences in rendered text nodes, numbered in render order to match the data hits.
export function highlightRule({ query, current }: MarkdownHighlight): RenderRule {
  let ordinal = 0;
  return (next, node, render, state) => {
    if (node.type !== RuleType.text) return renderRule(next, node, render, state);
    const text = node.text;
    const parts: React.ReactNode[] = [];
    let at = 0;
    for (const from of matchOffsets(text, query, foldCase(text))) {
      if (from < at) continue;
      parts.push(text.slice(at, from));
      const isCurrent = ordinal === current;
      parts.push(
        <mark key={from} data-find-current={isCurrent ? '' : undefined}>
          {text.slice(from, from + query.length)}
        </mark>,
      );
      ordinal += 1;
      at = from + query.length;
    }
    if (parts.length === 0) return next();
    parts.push(text.slice(at));
    return <span key={state.key}>{parts}</span>;
  };
}

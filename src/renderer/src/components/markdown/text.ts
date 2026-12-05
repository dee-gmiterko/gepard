import { parser, RuleType } from 'markdown-to-jsx/react';

export interface TextNode {
  node: object;
  text: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function collect(value: unknown, out: TextNode[]): void {
  if (Array.isArray(value)) {
    for (const item of value) collect(item, out);
    return;
  }
  if (!isRecord(value)) return;
  if (value.type === RuleType.text && typeof value.text === 'string') {
    out.push({ node: value, text: value.text });
  } else if (value.type === RuleType.table) {
    collect(value.header, out);
    collect(value.cells, out);
  } else {
    for (const [key, child] of Object.entries(value)) if (key !== 'attrs') collect(child, out);
  }
}

const SEPARATOR = '\n';

export function textNodes(ast: unknown): TextNode[] {
  const out: TextNode[] = [];
  collect(ast, out);
  return out;
}

export function textOffsets(nodes: readonly TextNode[]): WeakMap<object, number> {
  const offsets = new WeakMap<object, number>();
  let at = 0;
  for (const { node, text } of nodes) {
    offsets.set(node, at);
    at += text.length + SEPARATOR.length;
  }
  return offsets;
}

export function markdownText(source: string): string {
  return textNodes(parser(source, { disableParsingRawHTML: true }))
    .map((node) => node.text)
    .join(SEPARATOR);
}

import { parser, RuleType } from 'markdown-to-jsx/react';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function collect(value: unknown, out: string[]): void {
  if (Array.isArray(value)) {
    for (const item of value) collect(item, out);
    return;
  }
  if (!isRecord(value)) return;
  if (value.type === RuleType.text && typeof value.text === 'string') {
    out.push(value.text);
  } else if (value.type === RuleType.table) {
    collect(value.header, out);
    collect(value.cells, out);
  } else {
    for (const [key, child] of Object.entries(value)) if (key !== 'attrs') collect(child, out);
  }
}

// The text nodes the renderer shows, in render order, so find hits match the highlighted marks.
export function markdownText(source: string): string {
  const out: string[] = [];
  collect(parser(source, { disableParsingRawHTML: true }), out);
  return out.join('\n');
}

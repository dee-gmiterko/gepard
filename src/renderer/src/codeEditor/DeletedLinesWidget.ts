import { WidgetType } from '@codemirror/view';
import { findColors } from '../helpers/color';
import { createSwatch } from './colorSwatches';

export class DeletedLinesWidget extends WidgetType {
  constructor(private readonly lines: readonly string[]) {
    super();
  }
  eq(other: DeletedLinesWidget): boolean {
    return (
      other.lines.length === this.lines.length && other.lines.every((l, i) => l === this.lines[i])
    );
  }
  toDOM(): HTMLElement {
    const block = document.createElement('div');
    block.className = 'cm-deleted-lines';
    for (const text of this.lines) {
      const line = document.createElement('div');
      line.className = 'cm-deleted-line';
      let cursor = 0;
      for (const m of findColors(text)) {
        line.append(text.slice(cursor, m.from), createSwatch(m.css), text.slice(m.from, m.to));
        cursor = m.to;
      }
      line.append(text.slice(cursor) || (cursor === 0 ? '​' : ''));
      block.append(line);
    }
    return block;
  }
}

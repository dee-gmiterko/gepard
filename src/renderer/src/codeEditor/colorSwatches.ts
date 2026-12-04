import { syntaxTree } from '@codemirror/language';
import { RangeSetBuilder, type Extension } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  hoverTooltip,
  type DecorationSet,
  type Tooltip,
  type ViewUpdate,
} from '@codemirror/view';
import { findColors } from '../helpers/color';
import type { ColorPortals } from './ColorPortals';

const MAX_LINE_LENGTH = 10_000;

export function createSwatch(css: string): HTMLElement {
  const swatch = document.createElement('span');
  swatch.className = 'cm-color-swatch';
  swatch.style.setProperty('--cm-swatch', css);
  swatch.setAttribute('aria-hidden', 'true');
  return swatch;
}

class SwatchWidget extends WidgetType {
  constructor(private readonly css: string) {
    super();
  }

  eq(other: SwatchWidget): boolean {
    return other.css === this.css;
  }

  toDOM(): HTMLElement {
    return createSwatch(this.css);
  }
}

function buildDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const { doc } = view.state;
  let scanned = -1;
  for (const { from, to } of view.visibleRanges) {
    for (let pos = from; pos <= to;) {
      const line = doc.lineAt(pos);
      pos = line.to + 1;
      if (line.number <= scanned) continue;
      scanned = line.number;
      for (const m of findColors(line.text.slice(0, MAX_LINE_LENGTH))) {
        builder.add(
          line.from + m.from,
          line.from + m.from,
          Decoration.widget({ widget: new SwatchWidget(m.css), side: -1 }),
        );
      }
    }
  }
  return builder.finish();
}

const swatchDecorations = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = buildDecorations(view);
    }

    update(update: ViewUpdate): void {
      if (
        update.docChanged ||
        update.viewportChanged ||
        syntaxTree(update.startState) !== syntaxTree(update.state)
      ) {
        this.decorations = buildDecorations(update.view);
      }
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

export function colorTooltip(portals: ColorPortals): Extension {
  return hoverTooltip(
    (view, pos): Tooltip | null => {
      const line = view.state.doc.lineAt(pos);
      const offset = pos - line.from;
      const hit = findColors(line.text.slice(0, MAX_LINE_LENGTH)).find(
        (m) => offset >= m.from && offset <= m.to,
      );
      if (!hit) return null;
      return {
        pos: line.from + hit.from,
        end: line.from + hit.to,
        above: true,
        create: () => {
          const dom = document.createElement('div');
          portals.set(dom, hit.css);
          return { dom, destroy: () => portals.remove(dom) };
        },
      };
    },
    { hoverTime: 200, hideOnChange: true },
  );
}

export function colorSwatches(): Extension {
  return swatchDecorations;
}

export interface ColorMatch {
  from: number;
  to: number;
  css: string;
}

const COLOR =
  /(?<![\w&#])#([0-9a-f]{3,8})(?![\w-])|(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(([^()]*)\)/gi;
const FUNCTION_ARGS = /^[\w\s%.,/+-]+$/;
const HEX_LENGTHS = new Set([3, 4, 6, 8]);

export const MAX_COLORS_PER_SCAN = 500;

function browserSupportsColor(value: string): boolean {
  return typeof CSS === 'undefined' || typeof CSS.supports !== 'function'
    ? true
    : CSS.supports('color', value);
}

export function findColors(text: string): ColorMatch[] {
  const matches: ColorMatch[] = [];
  for (const m of text.matchAll(COLOR)) {
    const css = m[0];
    const hex = m[1];
    if (hex !== undefined ? !HEX_LENGTHS.has(hex.length) : !FUNCTION_ARGS.test(m[2])) continue;
    if (!browserSupportsColor(css)) continue;
    matches.push({ from: m.index, to: m.index + css.length, css });
    if (matches.length >= MAX_COLORS_PER_SCAN) break;
  }
  return matches;
}

import picomatch from 'picomatch';

const NUMBER = '[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)';
const NON_NEGATIVE_NUMBER = '\\+?(?:\\d+(?:\\.\\d*)?|\\.\\d+)';
const RGB_CHANNEL = `${NUMBER}%?`;
const ALPHA = `${NUMBER}%?`;
const NON_NEGATIVE_FILTER = new RegExp(`^\\s*${NON_NEGATIVE_NUMBER}%?\\s*$`);
const FILTER_ARGUMENTS = new Map<string, RegExp>([
  [
    'blur',
    new RegExp(
      `^\\s*(?:0|${NON_NEGATIVE_NUMBER}(?:px|em|rem|vw|vh|vmin|vmax|cm|mm|in|pt|pc|q))\\s*$`,
    ),
  ],
  ['brightness', NON_NEGATIVE_FILTER],
  ['contrast', NON_NEGATIVE_FILTER],
  ['grayscale', NON_NEGATIVE_FILTER],
  ['hue-rotate', /^\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:deg|rad|turn|grad)\s*$/],
  ['invert', NON_NEGATIVE_FILTER],
  ['opacity', NON_NEGATIVE_FILTER],
  ['saturate', NON_NEGATIVE_FILTER],
  ['sepia', NON_NEGATIVE_FILTER],
]);
const RGBA_ARGUMENTS = new RegExp(
  `^\\s*${RGB_CHANNEL}\\s*,\\s*${RGB_CHANNEL}\\s*,\\s*${RGB_CHANNEL}\\s*,\\s*${ALPHA}\\s*$`,
);

export const COLOR_MODULATION_EFFECTS = ['rgba', ...FILTER_ARGUMENTS.keys()] as const;

export interface CompiledColorModulationRule {
  matches: (path: string) => boolean;
  backgrounds: readonly string[];
  filters: readonly string[];
}

export interface ColorModulationStyle {
  background?: string;
  backdropFilter?: string;
}

function tokenize(rule: string): string[] {
  return rule.match(/\S+\([^()]*\)|\S+/g) ?? [];
}

function parseEffect(effect: string): { background: string } | { filter: string } | null {
  const parsed = /^([a-z-]+)\(([^()]*)\)$/i.exec(effect);
  if (!parsed) return null;
  const name = parsed[1].toLowerCase();
  const args = parsed[2];

  if (name === 'rgba') return RGBA_ARGUMENTS.test(args) ? { background: `rgba(${args})` } : null;
  const argumentPattern = FILTER_ARGUMENTS.get(name);
  return argumentPattern?.test(args) ? { filter: `${name}(${args})` } : null;
}

export function compileColorModulationRules(
  rules: readonly string[],
): CompiledColorModulationRule[] {
  const compiled: CompiledColorModulationRule[] = [];

  for (const rule of rules) {
    const [pattern, ...effectTokens] = tokenize(rule.trim());
    if (!pattern || effectTokens.length === 0) continue;

    const effects = effectTokens.map(parseEffect);
    if (effects.some((effect) => effect === null)) continue;

    try {
      const matcher = picomatch(pattern, { dot: true });
      compiled.push({
        matches: matcher,
        backgrounds: effects.flatMap((effect) =>
          effect && 'background' in effect ? [effect.background] : [],
        ),
        filters: effects.flatMap((effect) =>
          effect && 'filter' in effect ? [effect.filter] : [],
        ),
      });
    } catch {
      continue;
    }
  }

  return compiled;
}

export function colorModulationStyle(
  path: string,
  rules: readonly CompiledColorModulationRule[],
): ColorModulationStyle | null {
  const backgrounds: string[] = [];
  const filters: string[] = [];

  for (const rule of rules) {
    if (!rule.matches(path)) continue;
    backgrounds.push(...rule.backgrounds);
    filters.push(...rule.filters);
  }

  if (backgrounds.length === 0 && filters.length === 0) return null;
  return {
    ...(backgrounds.length > 0
      ? {
          background: backgrounds
            .map((background) => `linear-gradient(${background}, ${background})`)
            .join(', '),
        }
      : {}),
    ...(filters.length > 0 ? { backdropFilter: filters.join(' ') } : {}),
  };
}

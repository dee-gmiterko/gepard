import { describe, expect, it } from 'vitest';
import { colorModulationStyle, compileColorModulationRules } from '../../helpers/colorModulation';

describe('compileColorModulationRules', () => {
  it('accepts CSS function arguments and applies effects to matching globs', () => {
    const rules = compileColorModulationRules([
      'src/**/*.ts rgba(255, 0, 0, 0.16) hue-rotate(90deg)',
    ]);

    expect(colorModulationStyle('src/file.ts', rules)).toEqual({
      background: 'linear-gradient(rgba(255, 0, 0, 0.16), rgba(255, 0, 0, 0.16))',
      backdropFilter: 'hue-rotate(90deg)',
    });
    expect(colorModulationStyle('docs/readme.md', rules)).toBeNull();
  });

  it('ignores malformed rules and effects not in the supported CSS function list', () => {
    const rules = compileColorModulationRules([
      'src/*.ts rgba(255, 0, 0, 0.2) url(https://example.com)',
      'src/*.ts rgb(255, 0, 0)',
      'src/*.ts hue-rotate(90)',
      '',
    ]);

    expect(rules).toEqual([]);
  });

  it('combines effects from matching global and project rules', () => {
    const rules = compileColorModulationRules([
      '**/*.ts rgba(0, 0, 255, 0.1)',
      'src/*.ts grayscale(0.5)',
    ]);

    expect(colorModulationStyle('src/a.ts', rules)).toEqual({
      background: 'linear-gradient(rgba(0, 0, 255, 0.1), rgba(0, 0, 255, 0.1))',
      backdropFilter: 'grayscale(0.5)',
    });
  });
});

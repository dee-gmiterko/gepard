import { describe, expect, it } from 'vitest';
import { findColors } from '../../src/helpers/color';

const css = (text: string): string[] => findColors(text).map((m) => m.css);

describe('findColors', () => {
  it('finds hex colors of every valid length', () => {
    expect(css('a #8B5B77 b #fff c #ABCD d #11223344')).toEqual([
      '#8B5B77',
      '#fff',
      '#ABCD',
      '#11223344',
    ]);
  });

  it('reports ranges', () => {
    expect(findColors('x: #8B5B77;')).toEqual([{ from: 3, to: 10, css: '#8B5B77' }]);
  });

  it('rejects invalid lengths and embedded hex', () => {
    expect(css('#12345 #1234567 #abcdefg abc#fff &#123; ##fff #fff-bar')).toEqual([]);
  });

  it('finds rgb, rgba, hsl and modern color functions', () => {
    expect(
      css(
        'rgb(1, 2, 3) rgba(0 0 0 / 50%) hsl(200deg 50% 50%) oklch(60% 0.2 30) color(display-p3 1 0 0)',
      ),
    ).toEqual([
      'rgb(1, 2, 3)',
      'rgba(0 0 0 / 50%)',
      'hsl(200deg 50% 50%)',
      'oklch(60% 0.2 30)',
      'color(display-p3 1 0 0)',
    ]);
  });

  it('skips functions with nested calls or variables', () => {
    expect(css('rgb(var(--x)) hsl(calc(1 + 2) 0% 0%) xrgb(1,2,3) my-rgb(1,2,3)')).toEqual([]);
  });

  it('skips named colors', () => {
    expect(css('red rebeccapurple')).toEqual([]);
  });
});

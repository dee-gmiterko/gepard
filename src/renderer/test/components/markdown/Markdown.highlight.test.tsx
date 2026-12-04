import { beforeAll, describe, expect, it, vi } from 'vitest';
import { findHits } from '../../../src/helpers/findHits';
import { Markdown, markdownText } from '../../../src/components/markdown';
import { waitFor } from '@testing-library/react';
import { renderWithProviders } from '../../support/render';
import { createWorld } from '../../support/world';

const scrollIntoView = vi.fn();

beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});

function marks(container: HTMLElement): { text: string; current: boolean }[] {
  return [...container.querySelectorAll('mark')].map((m) => ({
    text: m.textContent ?? '',
    current: m.hasAttribute('data-find-current'),
  }));
}

describe('Markdown highlight', () => {
  it('marks every occurrence and flags only the current one', async () => {
    const { container } = renderWithProviders(
      <Markdown highlight={{ query: 'foo', current: 1 }}>{'Foo one\n\nand **foo** two'}</Markdown>,
      createWorld().handlers,
    );

    await waitFor(() =>
      expect(marks(container)).toEqual([
        { text: 'Foo', current: false },
        { text: 'foo', current: true },
      ]),
    );
  });

  it('scrolls the current match into view', async () => {
    renderWithProviders(
      <Markdown highlight={{ query: 'foo', current: 0 }}>foo</Markdown>,
      createWorld().handlers,
    );

    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
  });

  it('renders no marks without a highlight', () => {
    const { container } = renderWithProviders(<Markdown>foo</Markdown>, createWorld().handlers);

    expect(marks(container)).toEqual([]);
  });
});

describe('markdownText', () => {
  const source =
    '[docs foo](https://example.com/foo) and `foo` and **foo**\n\n| a | b |\n| - | - |\n| foo | x |';

  it('leaves out syntax such as link URLs and code spans', () => {
    expect(findHits([{ id: 'x', text: markdownText(source) }], 'foo')).toHaveLength(3);
  });

  it('yields as many hits as visible marks, in the same order', async () => {
    const items = [{ id: 'x', text: markdownText(source) }];
    const hits = findHits(items, 'foo');
    const { container } = renderWithProviders(
      <Markdown highlight={{ query: 'foo', current: 2 }}>{source}</Markdown>,
      createWorld().handlers,
    );
    await waitFor(() => expect(marks(container)).toHaveLength(hits.length));
    const all = marks(container);

    expect(all.findIndex((m) => m.current)).toBe(2);
    expect(container.querySelector('mark[data-find-current]')?.closest('td')).not.toBeNull();
  });
});

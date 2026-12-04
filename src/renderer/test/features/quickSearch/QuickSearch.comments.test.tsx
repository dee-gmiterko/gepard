import { describe, expect, it } from 'vitest';
import { screen, within, type BoundFunctions, type queries } from '@testing-library/react';
import App from '../../../src/App';
import { renderWithProviders } from '../../support/render';
import { createWorld, fileThread } from '../../support/world';

async function openFindOnCommentsTab(query: string): Promise<{
  rendered: ReturnType<typeof renderWithProviders>;
  popup: BoundFunctions<typeof queries>;
}> {
  const world = createWorld({
    files: { 'a.ts': 'x\n' },
    threads: [
      fileThread('T_1', 'a.ts', 1, 'fix the foo'),
      fileThread('T_2', 'a.ts', 1, 'foo and more foo'),
    ],
  });
  const rendered = renderWithProviders(<App />, world.handlers);
  const { user } = rendered;
  await user.click(await screen.findByRole('tab', { name: 'Comments' }));
  await screen.findByText('fix the foo');
  await user.keyboard('{Control>}f{/Control}');
  const popup = within(await screen.findByRole('dialog', { name: 'Quick search' }));
  await user.type(popup.getByPlaceholderText('Find in file…'), query);
  return { rendered, popup };
}

describe('find in file on the comments tab', () => {
  it('shows the match count and steppable arrows over comment messages', async () => {
    const { rendered, popup } = await openFindOnCommentsTab('foo');

    expect(await popup.findByText('1 of 3')).toBeVisible();
    await rendered.user.click(popup.getByRole('button', { name: 'Next match' }));
    expect(await popup.findByText('2 of 3')).toBeVisible();
    await rendered.user.click(popup.getByRole('button', { name: 'Previous match' }));
    expect(await popup.findByText('1 of 3')).toBeVisible();
    await rendered.user.click(popup.getByRole('button', { name: 'Previous match' }));
    expect(await popup.findByText('3 of 3')).toBeVisible();
  });

  it('reports when nothing matches', async () => {
    const { popup } = await openFindOnCommentsTab('zzz');

    expect(await popup.findByText('No matches.')).toBeVisible();
  });
});

import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { FileCommits } from '../../../../src/features/content/fileDetail/FileCommits';
import { renderWithProviders } from '../../../support/render';
import { commit, createWorld, sha } from '../../../support/world';

describe('FileCommits', () => {
  it('stays closed without loading until opened, then lists commits for the file', async () => {
    const world = createWorld({ commits: [commit(sha('1'), 'Tidy the build')] });
    const { ipc, user } = renderWithProviders(<FileCommits path="src/a.ts" />, world.handlers);

    const toggle = await screen.findByRole('button', { name: 'Commits' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(ipc.callsTo('commits.list')).toEqual([]);

    await user.click(toggle);
    expect(await screen.findByText('Tidy the build')).toBeInTheDocument();
    expect(ipc.callsTo('commits.list').map((c) => c.path)).toEqual(['src/a.ts']);
  });
});

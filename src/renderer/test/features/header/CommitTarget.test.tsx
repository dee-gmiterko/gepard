import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import App from '../../../src/App';
import { renderWithProviders, type Rendered } from '../../support/render';
import { findOption, optionTexts, settle } from '../../support/options';
import { commit, createWorld, sha } from '../../support/world';

const recent = commit(sha('1'), 'Tidy the build');
const older = commit(sha('2'), 'Fix flaky timeout');

function renderApp(): Rendered {
  const world = createWorld({ commits: [recent], searchableCommits: [older] });
  return renderWithProviders(<App />, world.handlers);
}

describe('commit target', () => {
  it('targets a commit from the first page and persists the choice', async () => {
    const { user, ipc } = renderApp();
    const input = await screen.findByPlaceholderText('Commit…');

    await user.click(input);
    await user.click(await findOption('1111111 Tidy the build'));

    expect(input).toHaveValue('1111111 Tidy the build');
    await waitFor(() =>
      expect(ipc.callsTo('projects.setTargeting').at(-1)).toMatchObject({
        targeting: { pr: null, commit: recent.oid },
      }),
    );
    await waitFor(() =>
      expect(ipc.callsTo('pr.checkout').at(-1)).toMatchObject({
        target: { kind: 'commit', sha: recent.oid },
      }),
    );
  });

  it('finds an older commit through the server search', async () => {
    const { user, ipc } = renderApp();
    const input = await screen.findByPlaceholderText('Commit…');

    await user.type(input, 'flaky');

    await waitFor(() => expect(optionTexts()).toEqual(['2222222 Fix flaky timeout']));
    expect(ipc.callsTo('commits.list').map((c) => c.search)).toContain('flaky');
  });

  it('keeps the label of a commit picked from the server search', async () => {
    const { user } = renderApp();
    const input = await screen.findByPlaceholderText('Commit…');

    await user.type(input, 'flaky');
    await user.click(await findOption('2222222 Fix flaky timeout'));

    await settle();
    expect(input).toHaveValue('2222222 Fix flaky timeout');
  });

  describe('stepping', () => {
    function renderStepping(): Rendered {
      const world = createWorld({ commits: [recent, older] });
      return renderWithProviders(<App />, world.handlers);
    }

    it('jumps to the oldest commit with < and the newest with > when none is selected', async () => {
      const first = renderStepping();
      const input = await screen.findByPlaceholderText('Commit…');
      await first.user.click(await screen.findByRole('button', { name: 'Older commit' }));
      await waitFor(() => expect(input).toHaveValue('2222222 Fix flaky timeout'));
      first.unmount();

      const second = renderStepping();
      const input2 = await screen.findByPlaceholderText('Commit…');
      await second.user.click(await screen.findByRole('button', { name: 'Newer commit' }));
      await waitFor(() => expect(input2).toHaveValue('1111111 Tidy the build'));
    });

    it('steps between commits and disables the buttons at the ends', async () => {
      const { user } = renderStepping();
      const input = await screen.findByPlaceholderText('Commit…');
      const olderButton = await screen.findByRole('button', { name: 'Older commit' });
      const newerButton = await screen.findByRole('button', { name: 'Newer commit' });

      await user.click(olderButton);
      await waitFor(() => expect(input).toHaveValue('2222222 Fix flaky timeout'));
      expect(olderButton).toBeDisabled();

      await user.click(newerButton);
      await waitFor(() => expect(input).toHaveValue('1111111 Tidy the build'));
      expect(newerButton).toBeDisabled();
    });
  });
});

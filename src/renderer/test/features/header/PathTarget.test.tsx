import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import App from '../../../src/App';
import { renderWithProviders } from '../../support/render';
import { createWorld } from '../../support/world';

describe('path target', () => {
  it('persists comma-separated patterns with or without spaces as an array', async () => {
    const { user, ipc } = renderWithProviders(<App />, createWorld().handlers);
    const input = await screen.findByPlaceholderText('Path…');

    await user.type(input, 'src/*.ts,docs/**');
    await waitFor(() =>
      expect(ipc.callsTo('projects.setTargeting').at(-1)?.targeting.path).toEqual([
        'src/*.ts',
        'docs/**',
      ]),
    );

    await user.clear(input);
    await user.type(input, 'src/*.ts, docs/**');
    await waitFor(() =>
      expect(ipc.callsTo('projects.setTargeting').at(-1)?.targeting.path).toEqual([
        'src/*.ts',
        'docs/**',
      ]),
    );
  });
});

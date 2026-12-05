import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { useState } from 'react';
import { FindItem } from '../../src/helpers/findHits';
import { useFindSource, useRegisterFindSource, type FindSource } from '../../src/state/find';
import { renderWithProviders } from '../support/render';
import { createWorld } from '../support/world';

const first: FindSource = { items: [new FindItem('alpha')] };
const second: FindSource = { items: [new FindItem('beta')] };

interface Owner {
  key: string;
  source: FindSource | null;
}

function Register({ source }: { source: FindSource | null }): null {
  useRegisterFindSource(source);
  return null;
}

function Current(): React.JSX.Element {
  const source = useFindSource();
  return <div>{source === first ? 'first' : source === second ? 'second' : 'none'}</div>;
}

async function mount(steps: Owner[][]): Promise<() => Promise<void>> {
  function Harness(): React.JSX.Element {
    const [step, setStep] = useState(0);
    return (
      <>
        {steps[step].map((o) => (
          <Register key={o.key} source={o.source} />
        ))}
        <Current />
        <button onClick={() => setStep(step + 1)}>next</button>
      </>
    );
  }
  const { user } = renderWithProviders(<Harness />, createWorld().handlers);
  const next = await screen.findByRole('button', { name: 'next' });
  return () => user.click(next);
}

describe('find source registry', () => {
  it('removes a source when its owner unmounts', async () => {
    const next = await mount([[{ key: 'a', source: first }], []]);
    expect(screen.getByText('first')).toBeTruthy();
    await next();
    expect(screen.getByText('none')).toBeTruthy();
  });

  it('keeps the latest source when an earlier owner unmounts', async () => {
    const next = await mount([
      [{ key: 'a', source: first }],
      [
        { key: 'a', source: first },
        { key: 'b', source: second },
      ],
      [{ key: 'b', source: second }],
    ]);
    await next();
    expect(screen.getByText('second')).toBeTruthy();
    await next();
    expect(screen.getByText('second')).toBeTruthy();
  });

  it('ignores a null source so it cannot clear another owner', async () => {
    await mount([
      [
        { key: 'a', source: first },
        { key: 'b', source: null },
      ],
    ]);
    expect(screen.getByText('first')).toBeTruthy();
  });
});

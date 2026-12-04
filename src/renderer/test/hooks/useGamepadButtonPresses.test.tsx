import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useGamepadButtonPresses } from '../../src/gamepad/useGamepadButtonPresses';

let frames: FrameRequestCallback[];
let held: boolean;
let focused: boolean;

function runFrame(): void {
  const queued = frames;
  frames = [];
  act(() => {
    for (const cb of queued) cb(performance.now());
  });
}

function setFocus(next: boolean): void {
  focused = next;
  act(() => {
    window.dispatchEvent(new Event(next ? 'focus' : 'blur'));
  });
}

function setHidden(next: boolean): void {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => next });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

beforeEach(() => {
  frames = [];
  held = false;
  focused = true;
  vi.spyOn(document, 'hasFocus').mockImplementation(() => focused);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('navigator', {
    getGamepads: () => [
      { index: 0, connected: true, axes: [], buttons: [{ pressed: held }] } as unknown as Gamepad,
    ],
  });
});

afterEach(() => {
  setHidden(false);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useGamepadButtonPresses window activity', () => {
  it('reports a press while the window is active', () => {
    const onPress = vi.fn();
    renderHook(() => useGamepadButtonPresses(onPress));
    runFrame();
    held = true;
    runFrame();
    expect(onPress).toHaveBeenCalledExactlyOnceWith(0);
  });

  it('ignores presses while blurred', () => {
    const onPress = vi.fn();
    renderHook(() => useGamepadButtonPresses(onPress));
    runFrame();
    setFocus(false);
    held = true;
    runFrame();
    runFrame();
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does not fire for a button still held on refocus until it is pressed again', () => {
    const onPress = vi.fn();
    renderHook(() => useGamepadButtonPresses(onPress));
    runFrame();
    setFocus(false);
    held = true;
    setFocus(true);
    runFrame();
    runFrame();
    expect(onPress).not.toHaveBeenCalled();
    held = false;
    runFrame();
    held = true;
    runFrame();
    expect(onPress).toHaveBeenCalledExactlyOnceWith(0);
  });

  it('ignores presses while the document is hidden', () => {
    const onPress = vi.fn();
    renderHook(() => useGamepadButtonPresses(onPress));
    runFrame();
    setHidden(true);
    held = true;
    runFrame();
    runFrame();
    expect(onPress).not.toHaveBeenCalled();
  });
});

import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from 'react';

interface UseResizeHandleOptions {
  min: number;
  max: number;
  getMax?: () => number;
  sign: 1 | -1;
  axis?: 'x' | 'y';
  getValue: () => number;
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
}

export function useResizeHandle({
  min,
  max,
  getMax,
  sign,
  axis = 'x',
  getValue,
  onChange,
  onCommit,
}: UseResizeHandleOptions): { onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void } {
  const cleanupRef = useRef<(() => void) | null>(null);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      e.preventDefault();
      const el = e.currentTarget;
      el.setPointerCapture(e.pointerId);
      const start = axis === 'x' ? e.clientX : e.clientY;
      const limit = Math.min(max, getMax?.() ?? max);
      const lower = Math.min(min, limit);
      const startValue = Math.min(getValue(), limit);
      let latest = startValue;

      const move = (ev: globalThis.PointerEvent): void => {
        const delta = ((axis === 'x' ? ev.clientX : ev.clientY) - start) * sign;
        latest = Math.min(limit, Math.max(lower, startValue + delta));
        onChange(latest);
      };
      // Browsers fire pointercancel instead of pointerup when they interrupt a gesture.
      const end = (): void => {
        cleanupRef.current?.();
        onCommit(latest);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      cleanupRef.current = () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', end);
        el.removeEventListener('pointercancel', end);
        cleanupRef.current = null;
      };
    },
    [min, max, getMax, sign, axis, getValue, onChange, onCommit],
  );

  return { onPointerDown };
}

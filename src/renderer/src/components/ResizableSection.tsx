import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { useResizeHandle } from '../hooks/useResizeHandle';
import { RowResizeHandle } from './ResizeHandle';

const Handle = styled(RowResizeHandle)<{ $edge: 'top' | 'bottom' }>`
  ${({ $edge }) => $edge}: -3px;
`;

interface ResizableSectionProps {
  height: number;
  min: number;
  max: number;
  maxShare?: number;
  edge: 'top' | 'bottom';
  // 'height' fixes the size; 'maxHeight' only caps it so short content stays compact.
  mode?: 'height' | 'maxHeight';
  onCommit: (height: number) => void;
  className?: string;
  children: React.ReactNode;
}

export function ResizableSection({
  height,
  min,
  max,
  maxShare,
  edge,
  mode = 'height',
  onCommit,
  className,
  children,
}: ResizableSectionProps): React.JSX.Element {
  const [live, setLive] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const shownRef = useRef(height);
  useLayoutEffect(() => {
    shownRef.current = live ?? height;
  });
  const getValue = useCallback(() => shownRef.current, []);
  const getMax = useCallback(
    () =>
      maxShare === undefined
        ? Infinity
        : (ref.current?.parentElement?.clientHeight ?? Infinity) * maxShare,
    [maxShare],
  );
  const handleCommit = useCallback(
    (value: number) => {
      setLive(null);
      onCommit(value);
    },
    [onCommit],
  );

  const { onPointerDown } = useResizeHandle({
    min,
    max,
    getMax,
    sign: edge === 'bottom' ? 1 : -1,
    axis: 'y',
    getValue,
    onChange: setLive,
    onCommit: handleCommit,
  });

  return (
    <div ref={ref} className={className} style={{ position: 'relative', [mode]: live ?? height }}>
      <Handle $edge={edge} onPointerDown={onPointerDown} />
      {children}
    </div>
  );
}

import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';
import type { ColorPortals } from '../../../../codeEditor/ColorPortals';

const Popup = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[1]};
  padding: ${({ theme }) => theme.space[2]};
`;

const Label = styled.div`
  font-family: ${({ theme }) => theme.font.mono};
  font-size: ${({ theme }) => theme.font.size.xs};
  color: ${({ theme }) => theme.colors.fgMuted};
`;

const Preview = styled.div`
  width: 250px;
  height: 250px;
  box-sizing: border-box;
  border: 1px solid ${({ theme }) => theme.colors.borderStrong};
  border-radius: ${({ theme }) => theme.radius.sm};
  background-color: ${({ theme }) => theme.colors.bg};
  background-image:
    linear-gradient(var(--color), var(--color)),
    conic-gradient(
      ${({ theme }) => theme.colors.border} 25%,
      transparent 0 50%,
      ${({ theme }) => theme.colors.border} 0 75%,
      transparent 0
    );
  background-size:
    100% 100%,
    12px 12px;
`;

function ColorPopup({ css }: { css: string }): React.JSX.Element {
  return (
    <Popup>
      <Label>{css}</Label>
      <Preview style={{ '--color': css }} />
    </Popup>
  );
}

export function ColorPopupHost({ portals }: { portals: ColorPortals }): React.JSX.Element | null {
  const portal = useSyncExternalStore(portals.subscribe, portals.getSnapshot);
  if (!portal) return null;
  return createPortal(<ColorPopup css={portal.css} />, portal.dom, String(portal.key));
}

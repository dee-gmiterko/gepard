import { useMemo } from 'react';
import styled from 'styled-components';
import { colorModulationStyle, compileColorModulationRules } from '@gepard/common';
import { useColorModulation } from '../../../queries/colorModulation';

const Overlay = styled.div`
  position: absolute;
  z-index: 1;
  inset: 0;
  pointer-events: none;
`;

export function ColorModulationOverlay({ path }: { path: string }): React.JSX.Element | null {
  const global = useColorModulation('global');
  const project = useColorModulation('project');
  const globalRules = useMemo(() => compileColorModulationRules(global.data ?? []), [global.data]);
  const projectRules = useMemo(
    () => compileColorModulationRules(project.data ?? []),
    [project.data],
  );
  const style = useMemo(
    () => colorModulationStyle(path, [...globalRules, ...projectRules]),
    [path, globalRules, projectRules],
  );

  return style ? <Overlay aria-hidden="true" style={style} /> : null;
}

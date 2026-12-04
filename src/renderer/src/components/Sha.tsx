import styled from 'styled-components';
import { shortSha } from '../helpers/sha';
import { Caption } from './Caption';

const Mono = styled(Caption)`
  font-family: ${({ theme }) => theme.font.mono};
`;

export function Sha({ sha }: { sha: string }): React.JSX.Element {
  return <Mono title={sha}>{shortSha(sha)}</Mono>;
}

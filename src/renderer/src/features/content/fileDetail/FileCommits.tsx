import { useState } from 'react';
import styled from 'styled-components';
import { ChevronDown, ChevronRight } from 'react-feather';
import { defineMessages, FormattedMessage } from 'react-intl';
import { useTargeting } from '../../../state/hooks';
import { useFileCommits } from '../../../queries/prs';
import { Caption } from '../../../components/Caption';
import { Message } from '../../../components/Message';
import { focusVisible } from '../../../components/controlStyles';
import { useTargetActions } from '../../header/useTargetActions';

const messages = defineMessages({
  title: {
    id: 'content.fileCommits.title',
    defaultMessage: 'Commits',
  },
  loading: {
    id: 'content.fileCommits.loading',
    defaultMessage: 'Loading commits…',
  },
  empty: {
    id: 'content.fileCommits.empty',
    defaultMessage: 'No commits changed this file.',
  },
});

const SHORT_SHA_LENGTH = 7;
const LIST_MAX_HEIGHT = '160px';

const Section = styled.div`
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  min-width: 0;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`;

const Toggle = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]};
  padding: ${({ theme }) => theme.space[2]} ${({ theme }) => theme.space[3]};
  border: none;
  background: none;
  font: inherit;
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.fg};
  text-align: left;
  cursor: pointer;
  ${focusVisible}

  &:hover {
    background: ${({ theme }) => theme.colors.bgHover};
  }
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  max-height: ${LIST_MAX_HEIGHT};
  overflow: auto;
`;

const Row = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: baseline;
  gap: ${({ theme }) => theme.space[2]};
  padding: ${({ theme }) => theme.space[1]} ${({ theme }) => theme.space[3]};
  border: none;
  background: ${({ $active, theme }) => ($active ? theme.colors.bgHover : 'none')};
  font: inherit;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.colors.fg};
  text-align: left;
  cursor: pointer;
  ${focusVisible}

  &:hover {
    background: ${({ theme }) => theme.colors.bgHover};
  }
`;

const Sha = styled(Caption)`
  font-family: ${({ theme }) => theme.font.mono};
`;

const Headline = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export function FileCommits({ path }: { path: string }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const targeting = useTargeting();
  const { setCommit } = useTargetActions();
  const { data, isLoading } = useFileCommits(path, open);
  const commits = data ?? [];

  return (
    <Section>
      <Toggle type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        <FormattedMessage {...messages.title} />
      </Toggle>
      {open &&
        (isLoading ? (
          <Message>
            <FormattedMessage {...messages.loading} />
          </Message>
        ) : commits.length === 0 ? (
          <Message>
            <FormattedMessage {...messages.empty} />
          </Message>
        ) : (
          <List>
            {commits.map((commit) => (
              <Row
                key={commit.oid}
                type="button"
                $active={targeting.commit === commit.oid}
                title={commit.messageHeadline}
                onClick={() => setCommit(commit.oid)}
              >
                <Sha>{commit.oid.slice(0, SHORT_SHA_LENGTH)}</Sha>
                <Headline>{commit.messageHeadline}</Headline>
              </Row>
            ))}
          </List>
        ))}
    </Section>
  );
}

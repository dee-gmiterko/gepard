import { useState } from 'react';
import styled from 'styled-components';
import { ChevronDown, ChevronRight } from 'react-feather';
import { defineMessages, FormattedMessage } from 'react-intl';
import { useLayout, useTargeting } from '../../../state/hooks';
import { useUiDispatch } from '../../../state/UiContext';
import { useSetLayout } from '../../../queries/projects';
import { useFileCommits } from '../../../queries/prs';
import { Sha } from '../../../components/Sha';
import { ResizableSection } from '../../../components/ResizableSection';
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

const MIN_LIST_HEIGHT = 60;
const MAX_LIST_HEIGHT = 480;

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

const Title = styled.span`
  flex: 1;
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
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
  const layout = useLayout();
  const dispatch = useUiDispatch();
  const setLayout = useSetLayout();

  function commitListHeight(value: number): void {
    dispatch({ type: 'layout/setFileCommitsListHeight', height: value });
    setLayout.mutate({ ...layout, fileCommitsListHeight: value });
  }

  return (
    <Section>
      <Toggle type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Title>
          <FormattedMessage {...messages.title} />
        </Title>
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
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
          <ResizableSection
            height={layout.fileCommitsListHeight}
            min={MIN_LIST_HEIGHT}
            max={MAX_LIST_HEIGHT}
            edge="bottom"
            mode="maxHeight"
            onCommit={commitListHeight}
          >
            <List>
              {commits.map((commit) => (
                <Row
                  key={commit.oid}
                  type="button"
                  $active={targeting.commit === commit.oid}
                  title={commit.messageHeadline}
                  onClick={() => setCommit(commit.oid)}
                >
                  <Sha sha={commit.oid} />
                  <Headline>{commit.messageHeadline}</Headline>
                </Row>
              ))}
            </List>
          </ResizableSection>
        ))}
    </Section>
  );
}

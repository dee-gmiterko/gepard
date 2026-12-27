import styled from 'styled-components';
import { Copy, X } from 'react-feather';
import { defineMessages, FormattedMessage, useIntl } from 'react-intl';
import { useUiDispatch } from '../../../state/UiContext';
import { useActiveFile, useLayout, useTargeting } from '../../../state/hooks';
import { useSetLayout } from '../../../queries/projects';
import { useIsCheckedOutChangedFile } from '../../../queries/review';
import { ellipsis } from '../../../components/Ellipsis';
import { IconButton } from '../../../components/IconButton';
import { ResizableSection } from '../../../components/ResizableSection';
import { ResizablePanel } from '../../../components/ResizablePanel';
import { Inline, Stack } from '../../../components/Layout';
import { Message } from '../../../components/Message';
import { FileComments } from '../../commentEditor/FileComments';
import { FilePrComments } from '../../commentEditor/FilePrComments';
import { FileCommits } from './FileCommits';
import { SymbolsTree } from './SymbolsTree';
import { FileControls } from './FileControls';
import { MassActions } from './massActions/MassActions';
import { useMassActions } from './massActions/useMassActions';

const MIN_WIDTH = 220;
const MAX_WIDTH = 640;
const MIN_BOTTOM_HEIGHT = 120;
const MAX_BOTTOM_HEIGHT = 1200;

const messages = defineMessages({
  title: {
    id: 'content.fileCommentsPanel.title',
    defaultMessage: 'File details',
  },
  copy: {
    id: 'content.fileCommentsPanel.copyPath',
    defaultMessage: 'Copy',
  },
  close: {
    id: 'content.fileCommentsPanel.close',
    defaultMessage: 'Close file details',
  },
  noFileSelected: {
    id: 'content.fileCommentsPanel.noFileSelected',
    defaultMessage: 'No file selected',
  },
});

const Panel = styled(ResizablePanel)`
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-height: 0;
  border-left: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.bgSubtle};
`;

const Header = styled(Inline)`
  padding: ${({ theme }) => theme.space[2]} ${({ theme }) => theme.space[3]};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: 600;
  color: ${({ theme }) => theme.colors.fg};
`;

const Title = styled.span`
  flex: 1;
  min-width: 0;
`;

const PathRow = styled(Inline)`
  padding: ${({ theme }) => theme.space[2]} ${({ theme }) => theme.space[3]};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  font-family: ${({ theme }) => theme.font.mono};
  font-size: ${({ theme }) => theme.font.size.xs};
  color: ${({ theme }) => theme.colors.fgMuted};
`;

const PathText = styled.span`
  display: flex;
  flex: 1;
  min-width: 0;
`;

const PathHead = styled.span`
  min-width: 0;
  ${ellipsis}
`;

const PathTail = styled.span`
  flex-shrink: 0;
  white-space: nowrap;
`;

const TAIL_LENGTH = 24;

const Top = styled.div`
  min-width: 0;
`;

const Bottom = styled(ResizableSection)`
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
`;

const Body = styled.div`
  min-height: 0;
  overflow: auto;
  padding: ${({ theme }) => theme.space[2]};
`;

export function FileDetailPanel(): React.JSX.Element | null {
  const intl = useIntl();
  const layout = useLayout();
  const targeting = useTargeting();
  const dispatch = useUiDispatch();
  const setLayout = useSetLayout();
  const path = useActiveFile();
  const isChangedFile = useIsCheckedOutChangedFile(path);
  const { sameSet, similarSet, deletedSet, removedSet, movedSet, importOnlySet, replacementSet } =
    useMassActions(path);

  function commitWidth(value: number): void {
    dispatch({ type: 'layout/setFileCommentsPanelWidth', width: value });
    setLayout.mutate({ ...layout, fileCommentsPanelWidth: value });
  }

  function commitBottomHeight(value: number): void {
    dispatch({ type: 'layout/setFileDetailBottomHeight', height: value });
    setLayout.mutate({ ...layout, fileDetailBottomHeight: value });
  }

  if (!layout.fileCommentsPanelOpen) return null;

  function close(): void {
    dispatch({ type: 'layout/setFileCommentsPanelOpen', open: false });
    setLayout.mutate({ ...layout, fileCommentsPanelOpen: false });
  }

  return (
    <Panel
      width={layout.fileCommentsPanelWidth}
      min={MIN_WIDTH}
      max={MAX_WIDTH}
      maxShare={0.4}
      edge="left"
      onCommit={commitWidth}
    >
      <Top>
        <Header>
          <Title>{intl.formatMessage(messages.title)}</Title>
          <IconButton
            icon={X}
            size={14}
            label={intl.formatMessage(messages.close)}
            onClick={close}
          />
        </Header>
        {path !== null && (
          <PathRow>
            <PathText title={path}>
              <PathHead>{path.slice(0, Math.max(0, path.length - TAIL_LENGTH))}</PathHead>
              <PathTail>{path.slice(-TAIL_LENGTH)}</PathTail>
            </PathText>
            <IconButton
              icon={Copy}
              size={14}
              label={intl.formatMessage(messages.copy)}
              onClick={() => void navigator.clipboard.writeText(path)}
            />
          </PathRow>
        )}
        {layout.fileControlsDocked && <FileControls docked />}
      </Top>
      {path !== null ? (
        <>
          <Body>
            {isChangedFile ? (
              <Stack>
                <MassActions
                  sameSet={sameSet}
                  similarSet={similarSet}
                  deletedSet={deletedSet}
                  removedSet={removedSet}
                  movedSet={movedSet}
                  importOnlySet={importOnlySet}
                  replacementSet={replacementSet}
                />
                <FileComments key={path} path={path} />
              </Stack>
            ) : targeting.pr === null ? (
              <FileComments key={path} path={path} />
            ) : (
              <FilePrComments key={path} path={path} />
            )}
          </Body>
          <Bottom
            height={layout.fileDetailBottomHeight}
            min={MIN_BOTTOM_HEIGHT}
            max={MAX_BOTTOM_HEIGHT}
            maxShare={0.8}
            edge="top"
            onCommit={commitBottomHeight}
          >
            <FileCommits key={path} path={path} />
            <SymbolsTree path={path} />
          </Bottom>
        </>
      ) : (
        <Body>
          <Message tone="subtle">
            <FormattedMessage {...messages.noFileSelected} />
          </Message>
        </Body>
      )}
    </Panel>
  );
}

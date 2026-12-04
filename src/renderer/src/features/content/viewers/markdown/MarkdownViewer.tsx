import { useMemo } from 'react';
import styled from 'styled-components';
import { defineMessages, FormattedMessage } from 'react-intl';
import { useCurrentHead } from '../../../../queries/projects';
import { useFileContent, useFileDiff } from '../../../../queries/files';
import { Message } from '../../../../components/Message';
import {
  markdownDiffSegments,
  markdownText,
  type MarkdownSegment,
  type MarkdownViewType,
} from '../../../../components/markdown';
import type { FindItem } from '../../../../helpers/findHits';
import { FindMarkdown } from '../../../quickSearch/FindMarkdown';
import { useRegisterFindSource, type FindSource } from '../../../quickSearch/findSource';
import { CodeViewer } from '../code/CodeViewer';
import { DiffViewer } from '../diff/DiffViewer';

const messages = defineMessages({
  loading: {
    id: 'content.viewer.loading',
    defaultMessage: 'Loading…',
  },
});

const Page = styled.div.attrs<{ 'data-gamepad-scroll': string }>({ 'data-gamepad-scroll': '' })`
  height: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: ${({ theme }) => theme.space[3]};
  overflow: auto;
`;

const Block = styled.div<{ $kind: MarkdownSegment['kind'] }>`
  padding: 0 ${({ theme }) => theme.space[2]};
  ${({ $kind, theme }) =>
    $kind === 'add'
      ? `background: ${theme.colors.diffAddBg}; color: ${theme.colors.diffAddFg};`
      : $kind === 'delete'
        ? `background: ${theme.colors.diffDelBg}; color: ${theme.colors.diffDelFg};`
        : ''}
`;

function Loading(): React.JSX.Element {
  return (
    <Message layout="center">
      <FormattedMessage {...messages.loading} />
    </Message>
  );
}

const FILE_FIND_ID = 'markdown-file';

function useMarkdownFindSource(items: FindItem[] | null): void {
  const source = useMemo<FindSource | null>(() => (items ? { items } : null), [items]);
  useRegisterFindSource(source);
}

function FilePreview({ path }: { path: string }): React.JSX.Element {
  const sha = useCurrentHead() ?? '';
  const { data } = useFileContent(sha, path);
  const items = useMemo(
    () => (data?.kind === 'text' ? [{ id: FILE_FIND_ID, text: markdownText(data.text) }] : null),
    [data],
  );
  useMarkdownFindSource(items);
  if (!data) return <Loading />;
  if (data.kind !== 'text') return <CodeViewer path={path} />;
  return (
    <Page>
      <FindMarkdown findId={FILE_FIND_ID}>{data.text}</FindMarkdown>
    </Page>
  );
}

function DiffPreview({ path }: { path: string }): React.JSX.Element {
  const { data } = useFileDiff(path);
  const segments = useMemo(
    () => (data?.kind === 'text' ? markdownDiffSegments(data.rows) : []),
    [data],
  );
  const items = useMemo(
    () =>
      data?.kind === 'text' && data.rows.length > 0
        ? segments.map((s) => ({ id: s.key, text: markdownText(s.text) }))
        : null,
    [data, segments],
  );
  useMarkdownFindSource(items);
  if (!data) return <Loading />;
  if (data.kind !== 'text' || data.rows.length === 0) return <DiffViewer path={path} />;
  return (
    <Page>
      {segments.map((segment) => (
        <Block key={segment.key} $kind={segment.kind}>
          <FindMarkdown findId={segment.key}>{segment.text}</FindMarkdown>
        </Block>
      ))}
    </Page>
  );
}

export function MarkdownViewer({
  path,
  type,
}: {
  path: string;
  type: MarkdownViewType;
}): React.JSX.Element {
  return type === 'diff' ? <DiffPreview path={path} /> : <FilePreview path={path} />;
}

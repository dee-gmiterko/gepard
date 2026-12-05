import { useMemo } from 'react';
import styled from 'styled-components';
import { defineMessages, FormattedMessage } from 'react-intl';
import { useCurrentHead } from '../../../../queries/projects';
import { useFileContent, useFileDiff } from '../../../../queries/files';
import { Message } from '../../../../components/Message';
import {
  Markdown,
  markdownDiffSegments,
  markdownText,
  type MarkdownSegment,
  type MarkdownViewType,
} from '../../../../components/markdown';
import { FindItem } from '../../../../helpers/findHits';
import { useItemHighlight, useRegisterFindSource, type FindSource } from '../../../../state/find';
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

function useMarkdownFindSource(items: FindItem[]): void {
  const source = useMemo<FindSource | null>(() => (items.length > 0 ? { items } : null), [items]);
  useRegisterFindSource(source);
}

function FilePreview({ path }: { path: string }): React.JSX.Element {
  const sha = useCurrentHead() ?? '';
  const { data } = useFileContent(sha, path);
  const item = useMemo(
    () => (data?.kind === 'text' ? new FindItem(markdownText(data.text)) : null),
    [data],
  );
  useMarkdownFindSource(useMemo(() => (item ? [item] : []), [item]));
  const highlight = useItemHighlight(item);
  if (!data) return <Loading />;
  if (data.kind !== 'text') return <CodeViewer path={path} />;
  return (
    <Page>
      <Markdown highlight={highlight}>{data.text}</Markdown>
    </Page>
  );
}

function SegmentBlock({
  segment,
  item,
}: {
  segment: MarkdownSegment;
  item: FindItem;
}): React.JSX.Element {
  const highlight = useItemHighlight(item);
  return (
    <Block $kind={segment.kind}>
      <Markdown highlight={highlight}>{segment.text}</Markdown>
    </Block>
  );
}

function DiffPreview({ path }: { path: string }): React.JSX.Element {
  const { data } = useFileDiff(path);
  const segments = useMemo(
    () =>
      data?.kind === 'text'
        ? markdownDiffSegments(data.rows).map((segment) => ({
            segment,
            item: new FindItem(markdownText(segment.text)),
          }))
        : [],
    [data],
  );
  useMarkdownFindSource(
    useMemo(
      () => (data?.kind === 'text' && data.rows.length > 0 ? segments.map((s) => s.item) : []),
      [data, segments],
    ),
  );
  if (!data) return <Loading />;
  if (data.kind !== 'text' || data.rows.length === 0) return <DiffViewer path={path} />;
  return (
    <Page>
      {segments.map(({ segment, item }) => (
        <SegmentBlock key={segment.key} segment={segment} item={item} />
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

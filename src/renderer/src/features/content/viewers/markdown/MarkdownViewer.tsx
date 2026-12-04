import { useMemo, useRef } from 'react';
import styled from 'styled-components';
import { defineMessages, FormattedMessage } from 'react-intl';
import { useCurrentHead } from '../../../../queries/projects';
import { useFileContent, useFileDiff } from '../../../../queries/files';
import { Message } from '../../../../components/Message';
import {
  Markdown,
  markdownDiffSegments,
  type MarkdownSegment,
  type MarkdownViewType,
} from '../../../../components/markdown';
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

// Scrolls the page to where the match sits in the source text, proportionally.
function useMarkdownFindSource(text: string | null): React.RefObject<HTMLDivElement | null> {
  const pageRef = useRef<HTMLDivElement>(null);
  const source = useMemo<FindSource | null>(
    () =>
      text === null
        ? null
        : {
            items: [{ id: 'markdown', text }],
            reveal: (hit) => {
              const page = pageRef.current;
              if (page && text.length > 0) {
                page.scrollTop =
                  (hit.from / text.length) * page.scrollHeight - page.clientHeight / 2;
              }
            },
          },
    [text],
  );
  useRegisterFindSource(source);
  return pageRef;
}

function FilePreview({ path }: { path: string }): React.JSX.Element {
  const sha = useCurrentHead() ?? '';
  const { data } = useFileContent(sha, path);
  const pageRef = useMarkdownFindSource(data?.kind === 'text' ? data.text : null);
  if (!data) return <Loading />;
  if (data.kind !== 'text') return <CodeViewer path={path} />;
  return (
    <Page ref={pageRef}>
      <Markdown>{data.text}</Markdown>
    </Page>
  );
}

function DiffPreview({ path }: { path: string }): React.JSX.Element {
  const { data } = useFileDiff(path);
  const segments = useMemo(
    () => (data?.kind === 'text' ? markdownDiffSegments(data.rows) : []),
    [data],
  );
  const pageRef = useMarkdownFindSource(
    data?.kind === 'text' && data.rows.length > 0 ? segments.map((s) => s.text).join('\n') : null,
  );
  if (!data) return <Loading />;
  if (data.kind !== 'text' || data.rows.length === 0) return <DiffViewer path={path} />;
  return (
    <Page ref={pageRef}>
      {segments.map((segment) => (
        <Block key={segment.key} $kind={segment.kind}>
          <Markdown>{segment.text}</Markdown>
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

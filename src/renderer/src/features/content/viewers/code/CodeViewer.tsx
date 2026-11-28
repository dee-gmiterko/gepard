import { useEffect, useMemo, useState } from 'react';
import { Compartment } from '@codemirror/state';
import { EditorView, lineNumbers } from '@codemirror/view';
import { defineMessages, FormattedMessage, useIntl } from 'react-intl';
import type { DiffRow } from '@gepard/common';
import { useActiveFile, useLayout, useRevealLine, useTargeting } from '../../../../state/hooks';
import { useCurrentHead } from '../../../../queries/projects';
import { useFileContent } from '../../../../queries/files';
import { useComments } from '../../../../queries/comments';
import { commentAffordanceGutter } from '../../../../codeEditor/commentAffordance';
import { commentBlockDecorations } from '../../../../codeEditor/commentBlocks';
import { CommentPortals } from '../../../../codeEditor/CommentPortals';
import { fullFileDiffDecorations } from '../../../../codeEditor/fullFileDiff';
import { useSetLineTarget } from '../../../../hooks/useSetLineTarget';
import { lineContextMenu } from '../../../../codeEditor/lineContextMenu';
import { pipelineGutter } from '../../../../codeEditor/pipeline';
import { useReadOnlyEditor } from '../../../../codeEditor/readOnlyEditor';
import { revealDocLine } from '../../../../codeEditor/reveal';
import { symbolTooltip } from '../../../../codeEditor/symbols';
import { codeViewCommentEntries } from '../../../../helpers/comment';
import { deletedLineDocLines, fullFileDiffMarks } from '../../../../helpers/diff';
import { EditorHost, NARROW_EDITOR_QUERY } from '../../../../components/EditorHost';
import { useMediaQuery } from '../../../../hooks/useMediaQuery';
import { Message } from '../../../../components/Message';
import { CommentPortalHost } from '../CommentPortalHost';
import { useGotoDefinition, useOpenLocation, useSymbolPortals } from '../useSymbolNavigation';
import { useViewerAnnotations } from '../useViewerAnnotations';
import { BinaryViewer } from '../binary/BinaryViewer';
import { ImageViewer } from '../image/ImageViewer';
import { MissingViewer } from '../missing/MissingViewer';
import { ColorPopupHost } from './ColorPopup';
import { SymbolPopupHost } from './SymbolPopup';

const messages = defineMessages({
  loading: {
    id: 'content.viewer.loading',
    defaultMessage: 'Loading…',
  },
});

export function CodeViewer({
  path,
  diffRows = null,
}: {
  path: string;
  diffRows?: readonly DiffRow[] | null;
}): React.JSX.Element {
  const sha = useCurrentHead() ?? '';
  const { data } = useFileContent(sha, path);

  if (!data)
    return (
      <Message layout="center">
        <FormattedMessage {...messages.loading} />
      </Message>
    );
  switch (data.kind) {
    case 'missing':
      return <MissingViewer path={path} />;
    case 'image':
      return <ImageViewer path={path} image={data.image} />;
    case 'binary':
      return <BinaryViewer path={path} size={data.size} />;
    case 'text':
      return <CodeText path={path} text={data.text} diffRows={diffRows} />;
  }
}

function CodeText({
  path,
  text,
  diffRows,
}: {
  path: string;
  text: string;
  diffRows: readonly DiffRow[] | null;
}): React.JSX.Element {
  const intl = useIntl();
  const activeFile = useActiveFile();
  const layout = useLayout();
  const revealLine = useRevealLine();
  const targeting = useTargeting();
  const unassigned = targeting.pr === null;
  const { data: threads } = useComments();
  const head = useCurrentHead() ?? '';
  const annotations = useViewerAnnotations(path);
  const symbolPortals = useSymbolPortals(head, path);
  const wrapLongLines = layout.wrapLongLines;
  const narrow = useMediaQuery(NARROW_EDITOR_QUERY);
  const goto = useGotoDefinition(path, symbolPortals);
  const setLineTarget = useSetLineTarget();
  const diffCompartment = useMemo(() => new Compartment(), []);
  const extensions = useMemo(
    () => [
      narrow ? [] : lineNumbers(),
      symbolTooltip(symbolPortals),
      goto,
      lineContextMenu(path, setLineTarget),
      wrapLongLines ? EditorView.lineWrapping : [],
      diffCompartment.of([]),
    ],
    [narrow, symbolPortals, goto, path, setLineTarget, wrapLongLines, diffCompartment],
  );
  const { containerRef, view, comments, commentGutter, colorPortals } = useReadOnlyEditor(
    path,
    text,
    extensions,
  );
  const [draft, setDraft] = useState<number | null>(null);
  const portals = useMemo(() => new CommentPortals(), []);
  const openLocation = useOpenLocation(view);

  const diffMarks = useMemo(() => (diffRows ? fullFileDiffMarks(diffRows) : null), [diffRows]);
  useEffect(() => {
    if (!view) return;
    view.dispatch({
      effects: diffCompartment.reconfigure(
        diffMarks ? fullFileDiffDecorations(view.state.doc, diffMarks) : [],
      ),
    });
  }, [diffMarks, view, diffCompartment, extensions, text]);

  useEffect(() => {
    if (!view) return;
    view.dispatch({
      effects: commentGutter.reconfigure([
        pipelineGutter(annotations, (line) => line, setDraft),
        commentAffordanceGutter(intl, () => true, setDraft),
      ]),
    });
  }, [view, commentGutter, intl, annotations]);

  useEffect(() => {
    if (!view) return;
    const entries = codeViewCommentEntries(
      threads ?? [],
      path,
      draft,
      unassigned ? null : head,
      diffRows,
    );
    view.dispatch({
      effects: comments.reconfigure(commentBlockDecorations(view.state.doc, entries, portals)),
    });
  }, [threads, draft, unassigned, path, head, diffRows, view, comments, portals, text]);

  useEffect(() => {
    if (!view || activeFile !== path || revealLine == null) return;
    const { line, side } = revealLine;
    const docLine = side === 'LEFT' && diffRows ? deletedLineDocLines(diffRows).get(line) : line;
    if (docLine != null) revealDocLine(view, docLine);
  }, [view, path, activeFile, revealLine, diffRows]);

  return (
    <>
      <EditorHost ref={containerRef} />
      <SymbolPopupHost portals={symbolPortals} sha={head} path={path} onOpen={openLocation} />
      <ColorPopupHost portals={colorPortals} />
      <CommentPortalHost portals={portals} onCloseDraft={() => setDraft(null)} />
    </>
  );
}

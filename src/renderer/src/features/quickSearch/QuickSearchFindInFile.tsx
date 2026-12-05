import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { defineMessages, FormattedMessage, useIntl } from 'react-intl';
import { ChevronDown, ChevronUp } from 'react-feather';
import { useActiveEditor } from '../../codeEditor/activeEditor';
import { revealDocRange } from '../../codeEditor/reveal';
import { Inline } from '../../components/Layout';
import { TextInput } from '../../components/TextInput';
import { Message } from '../../components/Message';
import {
  findBestMatch,
  foldCase,
  matchOffsets,
  nextMatch,
  type TextMatch,
} from '../../helpers/match';
import { useActionHandler } from '../../keyboard/actionHandlers';
import { useKeybindingOverrides } from '../../queries/keybindings';
import { bindingKeyLabel } from '../../helpers/key';
import { useQuickSearchAutoFocus } from './useQuickSearchAutoFocus';
import { useFindSource } from '../../state/find';
import { findMessages, FindStatus, FindStepButton } from './findCommon';
import { QuickSearchFindInSource } from './QuickSearchFindInSource';

const messages = defineMessages({
  findNoEditor: {
    id: 'quickSearch.find.noEditor',
    defaultMessage: 'No text file is open.',
  },
  findLine: {
    id: 'quickSearch.find.line',
    defaultMessage: 'Line {line}',
  },
  findPosition: {
    id: 'quickSearch.find.position',
    defaultMessage: '{index} of {total} · Line {line}',
  },
});

export function QuickSearchFindInFile({ onClose }: { onClose: () => void }): React.JSX.Element {
  const editor = useActiveEditor();
  const source = useFindSource();
  if (!editor && source) return <QuickSearchFindInSource onClose={onClose} />;
  return <QuickSearchFindInEditor onClose={onClose} />;
}

function QuickSearchFindInEditor({ onClose }: { onClose: () => void }): React.JSX.Element {
  const intl = useIntl();
  const inputRef = useQuickSearchAutoFocus();
  const editor = useActiveEditor();
  const [text, setText] = useState('');
  const [anchor] = useState(() => editor?.view.state.selection.main.from ?? 0);
  const [stepped, setStepped] = useState<TextMatch | null>(null);

  const doc = useMemo(() => editor?.doc.toString() ?? '', [editor]);
  const folded = useMemo(() => foldCase(doc), [doc]);
  const best = useMemo(() => findBestMatch(doc, text, anchor, folded), [doc, text, anchor, folded]);
  const offsets = useMemo(() => matchOffsets(doc, text, folded), [doc, text, folded]);
  const match = stepped ?? best;

  useEffect(() => {
    if (editor && match) revealDocRange(editor.view, match.from, match.to);
  }, [editor, match]);

  function step(direction: 1 | -1): void {
    if (!match) return;
    const next = nextMatch(doc, text, match, direction, folded);
    if (next) setStepped(next);
  }

  const { data: overrides } = useKeybindingOverrides();

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    onClose();
    editor?.view.focus();
  }

  useActionHandler('findNext', () => step(1));
  useActionHandler('findPrevious', () => step(-1));

  const line = editor && match ? editor.doc.lineAt(match.from).number : null;
  const index = match ? offsets.indexOf(match.from) : -1;
  const canStep = offsets.length > 1;

  return (
    <>
      <Inline $gap={1}>
        <TextInput
          ref={inputRef}
          type="text"
          value={text}
          placeholder={intl.formatMessage(findMessages.placeholder)}
          disabled={!editor}
          onChange={(e) => {
            setText(e.target.value);
            setStepped(null);
          }}
          onKeyDown={onKeyDown}
        />
        <FindStepButton
          icon={ChevronUp}
          label={intl.formatMessage(findMessages.previous)}
          disabled={!canStep}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(-1)}
        />
        <FindStepButton
          icon={ChevronDown}
          label={intl.formatMessage(findMessages.next)}
          disabled={!canStep}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(1)}
        />
      </Inline>
      {!editor ? (
        <Message layout="inline" tone="subtle">
          <FormattedMessage {...messages.findNoEditor} />
        </Message>
      ) : (
        <FindStatus>
          {line !== null && index !== -1 ? (
            <FormattedMessage
              {...messages.findPosition}
              values={{ index: index + 1, total: offsets.length, line }}
            />
          ) : line !== null ? (
            <FormattedMessage {...messages.findLine} values={{ line }} />
          ) : text ? (
            <FormattedMessage {...findMessages.noMatches} />
          ) : (
            <FormattedMessage
              {...findMessages.hint}
              values={{
                next: bindingKeyLabel('findNext', overrides),
                previous: bindingKeyLabel('findPrevious', overrides),
              }}
            />
          )}
        </FindStatus>
      )}
    </>
  );
}

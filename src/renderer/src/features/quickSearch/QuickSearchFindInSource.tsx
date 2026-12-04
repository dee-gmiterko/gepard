import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import styled from 'styled-components';
import { defineMessages, FormattedMessage, useIntl } from 'react-intl';
import { ChevronDown, ChevronUp } from 'react-feather';
import { IconButton } from '../../components/IconButton';
import { Inline } from '../../components/Layout';
import { TextInput } from '../../components/TextInput';
import { Caption } from '../../components/Caption';
import { findHits, hitOrdinal, stepIndex } from '../../helpers/findHits';
import { useActionHandler } from '../../keyboard/actionHandlers';
import { useKeybindingOverrides } from '../../queries/keybindings';
import { bindingKeyLabel } from '../../helpers/key';
import { useQuickSearchAutoFocus } from './useQuickSearchAutoFocus';
import { setFindHighlight, type FindSource } from './findSource';

const messages = defineMessages({
  placeholder: {
    id: 'quickSearch.find.placeholder',
    defaultMessage: 'Find in file…',
  },
  hint: {
    id: 'quickSearch.find.hint',
    defaultMessage: '{next}: next match, {previous}: previous, Esc: close.',
  },
  count: {
    id: 'quickSearch.find.count',
    defaultMessage: '{index} of {total}',
  },
  previous: {
    id: 'quickSearch.find.previous',
    defaultMessage: 'Previous match',
  },
  next: {
    id: 'quickSearch.find.next',
    defaultMessage: 'Next match',
  },
  noMatches: {
    id: 'quickSearch.find.noMatches',
    defaultMessage: 'No matches.',
  },
});

const Status = styled(Caption)`
  padding: 0 ${({ theme }) => theme.space[1]};
`;

const StepButton = styled(IconButton)`
  flex-shrink: 0;
`;

// Find-in-file over the message text of a view that has no code editor.
export function QuickSearchFindInSource({
  source,
  onClose,
}: {
  source: FindSource;
  onClose: () => void;
}): React.JSX.Element {
  const intl = useIntl();
  const inputRef = useQuickSearchAutoFocus();
  const { data: overrides } = useKeybindingOverrides();
  const [text, setText] = useState('');
  const [index, setIndex] = useState(0);

  const hits = useMemo(() => findHits(source.items, text), [source, text]);
  const position = hits.length > 0 ? Math.min(index, hits.length - 1) : -1;
  const hit = position === -1 ? null : hits[position];

  useEffect(() => {
    setFindHighlight({
      query: text,
      currentId: hit?.id ?? null,
      currentOrdinal: hit ? hitOrdinal(hits, hit) : 0,
    });
  }, [text, hits, hit]);

  useEffect(() => () => setFindHighlight(null), []);

  function step(direction: 1 | -1): void {
    setIndex(stepIndex(position, hits.length, direction));
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    onClose();
  }

  useActionHandler('findNext', () => step(1));
  useActionHandler('findPrevious', () => step(-1));

  const canStep = hits.length > 1;

  return (
    <>
      <Inline $gap={1}>
        <TextInput
          ref={inputRef}
          type="text"
          value={text}
          placeholder={intl.formatMessage(messages.placeholder)}
          onChange={(e) => {
            setText(e.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
        <StepButton
          icon={ChevronUp}
          label={intl.formatMessage(messages.previous)}
          disabled={!canStep}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(-1)}
        />
        <StepButton
          icon={ChevronDown}
          label={intl.formatMessage(messages.next)}
          disabled={!canStep}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(1)}
        />
      </Inline>
      <Status>
        {hit ? (
          <FormattedMessage
            {...messages.count}
            values={{ index: position + 1, total: hits.length }}
          />
        ) : text ? (
          <FormattedMessage {...messages.noMatches} />
        ) : (
          <FormattedMessage
            {...messages.hint}
            values={{
              next: bindingKeyLabel('findNext', overrides),
              previous: bindingKeyLabel('findPrevious', overrides),
            }}
          />
        )}
      </Status>
    </>
  );
}

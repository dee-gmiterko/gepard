import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { defineMessages, FormattedMessage, useIntl } from 'react-intl';
import { ChevronDown, ChevronUp } from 'react-feather';
import { Inline } from '../../components/Layout';
import { TextInput } from '../../components/TextInput';
import { Caption } from '../../components/Caption';
import { IconButton } from '../../components/IconButton';
import { findDomRanges } from '../../helpers/domFind';
import { useActionHandler } from '../../keyboard/actionHandlers';
import { useQuickSearchAutoFocus } from './useQuickSearchAutoFocus';

const messages = defineMessages({
  placeholder: {
    id: 'quickSearch.findPage.placeholder',
    defaultMessage: 'Find on page…',
  },
  position: {
    id: 'quickSearch.findPage.position',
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

const ALL = 'gepard-find';
const CURRENT = 'gepard-find-current';

function setHighlights(all: Range[], current: Range | null): void {
  if (typeof CSS === 'undefined' || !('highlights' in CSS)) return;
  CSS.highlights.delete(ALL);
  CSS.highlights.delete(CURRENT);
  if (all.length > 0) CSS.highlights.set(ALL, new Highlight(...all));
  if (current) CSS.highlights.set(CURRENT, new Highlight(current));
}

function reveal(range: Range): void {
  const el = range.startContainer.parentElement;
  el?.scrollIntoView({ block: 'center' });
  // Focus stays in the input, so the matched comment box is marked instead.
  const block = el?.closest<HTMLElement>('[data-find-block]') ?? null;
  for (const old of document.querySelectorAll('[data-find-active]')) {
    if (old !== block) old.removeAttribute('data-find-active');
  }
  block?.setAttribute('data-find-active', '');
}

// Find-in-file for viewers that render DOM instead of a code editor.
export function QuickSearchFindInPage({
  scope,
  onClose,
}: {
  scope: HTMLElement;
  onClose: () => void;
}): React.JSX.Element {
  const intl = useIntl();
  const inputRef = useQuickSearchAutoFocus();
  const [text, setText] = useState('');
  const [index, setIndex] = useState(0);
  const ranges = useMemo(() => findDomRanges(scope, text), [scope, text]);
  const current = ranges.length > 0 ? ranges[Math.min(index, ranges.length - 1)] : null;

  useEffect(() => {
    setHighlights(ranges, current);
    if (current) reveal(current);
  }, [ranges, current]);

  useEffect(
    () => () => {
      setHighlights([], null);
      for (const old of document.querySelectorAll('[data-find-active]')) {
        old.removeAttribute('data-find-active');
      }
    },
    [],
  );

  function step(direction: 1 | -1): void {
    if (ranges.length === 0) return;
    setIndex((i) => (i + direction + ranges.length) % ranges.length);
  }

  useActionHandler('findNext', () => step(1));
  useActionHandler('findPrevious', () => step(-1));

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      step(e.shiftKey ? -1 : 1);
    }
  }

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
        <IconButton
          icon={ChevronUp}
          label={intl.formatMessage(messages.previous)}
          disabled={ranges.length < 2}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(-1)}
        />
        <IconButton
          icon={ChevronDown}
          label={intl.formatMessage(messages.next)}
          disabled={ranges.length < 2}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => step(1)}
        />
      </Inline>
      {text && (
        <Caption>
          {current ? (
            <FormattedMessage
              {...messages.position}
              values={{ index: Math.min(index, ranges.length - 1) + 1, total: ranges.length }}
            />
          ) : (
            <FormattedMessage {...messages.noMatches} />
          )}
        </Caption>
      )}
    </>
  );
}

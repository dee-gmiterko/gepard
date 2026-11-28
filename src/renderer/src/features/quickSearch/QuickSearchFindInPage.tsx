import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { TextInput } from '../../components/TextInput';
import { findDomRanges } from '../../helpers/domFind';
import { useActionHandler } from '../../keyboard/actionHandlers';
import { useQuickSearchAutoFocus } from './useQuickSearchAutoFocus';

const messages = defineMessages({
  placeholder: {
    id: 'quickSearch.findPage.placeholder',
    defaultMessage: 'Find on page…',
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

// One stop per comment box (or per hit outside boxes), so stepping jumps between boxes.
function stops(ranges: Range[]): Range[] {
  const seen = new Set<Element>();
  return ranges.filter((range) => {
    const block = range.startContainer.parentElement?.closest('[data-find-block]');
    if (!block) return true;
    if (seen.has(block)) return false;
    seen.add(block);
    return true;
  });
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
  const steps = useMemo(() => stops(ranges), [ranges]);
  const current = steps.length > 0 ? steps[Math.min(index, steps.length - 1)] : null;

  useEffect(() => {
    setHighlights(ranges, current);
    current?.startContainer.parentElement?.scrollIntoView({ block: 'center' });
  }, [ranges, current]);

  useEffect(() => () => setHighlights([], null), []);

  function step(direction: 1 | -1): void {
    if (steps.length === 0) return;
    setIndex((i) => (i + direction + steps.length) % steps.length);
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
  );
}

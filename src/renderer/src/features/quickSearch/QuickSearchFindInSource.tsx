import { useEffect, type KeyboardEvent } from 'react';
import { defineMessages, FormattedMessage, useIntl } from 'react-intl';
import { ChevronDown, ChevronUp } from 'react-feather';
import { Inline } from '../../components/Layout';
import { TextInput } from '../../components/TextInput';
import { useActionHandler } from '../../keyboard/actionHandlers';
import { useKeybindingOverrides } from '../../queries/keybindings';
import { bindingKeyLabel } from '../../helpers/key';
import { useQuickSearchAutoFocus } from './useQuickSearchAutoFocus';
import { useFindMatches } from '../../state/find';
import { useFindState } from '../../state/hooks';
import { useUiDispatch } from '../../state/UiContext';
import { findMessages, FindStatus, FindStepButton } from './findCommon';

const messages = defineMessages({
  count: {
    id: 'quickSearch.find.count',
    defaultMessage: '{index} of {total}',
  },
});

export function QuickSearchFindInSource({ onClose }: { onClose: () => void }): React.JSX.Element {
  const intl = useIntl();
  const inputRef = useQuickSearchAutoFocus();
  const { data: overrides } = useKeybindingOverrides();
  const dispatch = useUiDispatch();
  const { query } = useFindState();
  const { hits, position, current } = useFindMatches();

  useEffect(() => () => dispatch({ type: 'find/close' }), [dispatch]);

  function step(direction: 1 | -1): void {
    dispatch({ type: 'find/step', direction, count: hits.length });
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
          value={query}
          placeholder={intl.formatMessage(findMessages.placeholder)}
          onChange={(e) => {
            dispatch({ type: 'find/setQuery', query: e.target.value });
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
      <FindStatus>
        {current ? (
          <FormattedMessage
            {...messages.count}
            values={{ index: position + 1, total: hits.length }}
          />
        ) : query ? (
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
    </>
  );
}

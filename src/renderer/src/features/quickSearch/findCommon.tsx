import styled from 'styled-components';
import { defineMessages } from 'react-intl';
import { IconButton } from '../../components/IconButton';
import { Caption } from '../../components/Caption';

export const findMessages = defineMessages({
  placeholder: {
    id: 'quickSearch.find.placeholder',
    defaultMessage: 'Find in file…',
  },
  hint: {
    id: 'quickSearch.find.hint',
    defaultMessage: '{next}: next match, {previous}: previous, Esc: close.',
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

export const FindStatus = styled(Caption)`
  padding: 0 ${({ theme }) => theme.space[1]};
`;

export const FindStepButton = styled(IconButton)`
  flex-shrink: 0;
`;

import styled from 'styled-components';
import { List } from 'react-feather';
import { defineMessages, FormattedMessage, useIntl, type MessageDescriptor } from 'react-intl';
import { useSetViewed, useViewed } from '../../../../queries/comments';
import { Button } from '../../../../components/Button';
import { IconButton } from '../../../../components/IconButton';
import { Inline } from '../../../../components/Layout';
import { useTargetActions } from '../../../header/useTargetActions';

const messages = defineMessages({
  markAllViewed: {
    id: 'content.massActions.markAllViewed',
    defaultMessage: 'Mark all viewed',
  },
  applied: {
    id: 'content.massActions.applied',
    defaultMessage: 'Viewed',
  },
  showFiles: {
    id: 'content.massActions.showFiles',
    defaultMessage: 'Show files',
  },
});

const Title = styled.span`
  flex: 1;
  min-width: 0;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.colors.fg};
`;

export function MassActionRow({
  message,
  paths,
}: {
  message: MessageDescriptor;
  paths: string[];
}): React.JSX.Element {
  const intl = useIntl();
  const { setPath } = useTargetActions();
  const { data: viewed } = useViewed();
  const setViewed = useSetViewed();
  const viewedPaths = new Set(viewed?.filter((v) => v.viewed).map((v) => v.path));
  const applied = paths.every((p) => viewedPaths.has(p));

  return (
    <Inline>
      <Title>
        <FormattedMessage {...message} values={{ count: paths.length - 1 }} />
      </Title>
      <Button
        variant={applied ? 'secondary' : 'primary'}
        aria-pressed={applied}
        onClick={() => setViewed.mutate({ paths, viewed: !applied })}
      >
        {intl.formatMessage(applied ? messages.applied : messages.markAllViewed)}
      </Button>
      <IconButton
        icon={List}
        size={14}
        label={intl.formatMessage(messages.showFiles)}
        onClick={() => setPath(paths)}
      />
    </Inline>
  );
}

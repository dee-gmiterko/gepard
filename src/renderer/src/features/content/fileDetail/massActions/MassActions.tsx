import { defineMessages } from 'react-intl';
import { Stack } from '../../../../components/Layout';
import { MassActionRow } from './MassActionRow';

const messages = defineMessages({
  same: {
    id: 'content.massActions.same',
    defaultMessage:
      'Same change also in: {count, plural, one {# other file} other {# other files}}',
  },
  similar: {
    id: 'content.massActions.similar',
    defaultMessage:
      'Similar change also in: {count, plural, one {# other file} other {# other files}}',
  },
  deleted: {
    id: 'content.massActions.deleted',
    defaultMessage: 'Full file removals: {count, plural, one {# other file} other {# other files}}',
  },
  removed: {
    id: 'content.massActions.removed',
    defaultMessage: 'Removals only: {count, plural, one {# other file} other {# other files}}',
  },
  moved: {
    id: 'content.massActions.moved',
    defaultMessage: 'Moved files: {count, plural, one {# other file} other {# other files}}',
  },
  importOnly: {
    id: 'content.massActions.importOnly',
    defaultMessage:
      'Import-only changes: {count, plural, one {# other file} other {# other files}}',
  },
  replacement: {
    id: 'content.massActions.replacement',
    defaultMessage:
      'Replacement changes: {count, plural, one {# other file} other {# other files}}',
  },
});

export function MassActions({
  sameSet,
  similarSet,
  deletedSet,
  removedSet,
  movedSet,
  importOnlySet,
  replacementSet,
}: {
  sameSet?: string[];
  similarSet?: string[];
  deletedSet?: string[];
  removedSet?: string[];
  movedSet?: string[];
  importOnlySet?: string[];
  replacementSet?: string[];
}): React.JSX.Element | null {
  if (
    !sameSet &&
    !similarSet &&
    !deletedSet &&
    !removedSet &&
    !movedSet &&
    !importOnlySet &&
    !replacementSet
  )
    return null;
  return (
    <Stack>
      {sameSet && <MassActionRow message={messages.same} paths={sameSet} />}
      {similarSet && <MassActionRow message={messages.similar} paths={similarSet} />}
      {deletedSet && <MassActionRow message={messages.deleted} paths={deletedSet} />}
      {removedSet && <MassActionRow message={messages.removed} paths={removedSet} />}
      {movedSet && <MassActionRow message={messages.moved} paths={movedSet} />}
      {importOnlySet && <MassActionRow message={messages.importOnly} paths={importOnlySet} />}
      {replacementSet && <MassActionRow message={messages.replacement} paths={replacementSet} />}
    </Stack>
  );
}

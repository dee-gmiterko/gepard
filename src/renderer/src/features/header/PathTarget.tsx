import { useEffect, useMemo, useRef, useState } from 'react';
import { Folder } from 'react-feather';
import { defineMessages, useIntl } from 'react-intl';
import { Combobox } from '../../components/Combobox';
import { IconField } from '../../components/IconField';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useTree } from '../../queries/files';
import { useTargeting } from '../../state/hooks';
import { useTargetActions } from './useTargetActions';
import { foldersOf, isValidRepoPath } from '../../helpers/paths';

const messages = defineMessages({
  placeholder: {
    id: 'header.pathTarget.placeholder',
    defaultMessage: 'Path…',
  },
});

interface PathTargetInputProps {
  committed: string[];
  folders: string[];
  isFetching: boolean;
  placeholder: string;
  onCommit: (raw: string) => void;
}

function PathTargetInput({
  committed,
  folders,
  isFetching,
  placeholder,
  onCommit,
}: PathTargetInputProps): React.JSX.Element {
  const [text, setText] = useState(committed.join(', '));
  const lastOwnCommitRef = useRef(committed.join(', '));

  useEffect(() => {
    const normalized = committed.join(', ');
    if (normalized === lastOwnCommitRef.current) return;
    lastOwnCommitRef.current = normalized;
    setText(normalized);
  }, [committed]);

  const onCommitRef = useRef(onCommit);
  useEffect(() => {
    onCommitRef.current = onCommit;
  });

  const debouncedText = useDebouncedValue(text, 50);
  useEffect(() => {
    const normalized = debouncedText
      .split(',')
      .map((path) => path.trim())
      .filter(Boolean)
      .join(', ');
    if (normalized === lastOwnCommitRef.current) return;
    lastOwnCommitRef.current = normalized;
    onCommitRef.current(debouncedText);
  }, [debouncedText]);

  function handleSelect(folder: string | null): void {
    const prefix = text.includes(',') ? `${text.slice(0, text.lastIndexOf(',') + 1)} ` : '';
    const next = folder === null ? '' : `${prefix}${folder}`;
    setText(next);
    lastOwnCommitRef.current = next.trim();
    onCommit(next);
  }

  return (
    <Combobox<string>
      items={folders}
      value={null}
      getKey={(f) => f}
      getLabel={(f) => f}
      loading={isFetching}
      placeholder={placeholder}
      onSelect={handleSelect}
      freeText={{ text, onTextChange: setText, searchText: text.split(',').at(-1)?.trim() }}
    />
  );
}

export function PathTarget(): React.JSX.Element {
  const intl = useIntl();
  const targeting = useTargeting();
  const { setPath } = useTargetActions();
  const tree = useTree();

  const folders = useMemo(() => foldersOf(tree.data ?? []), [tree.data]);

  function commit(raw: string): void {
    const paths = raw
      .split(',')
      .map((path) => path.trim())
      .filter(Boolean);
    if (!paths.every(isValidRepoPath)) return;
    setPath(paths);
  }

  return (
    <IconField icon={Folder}>
      <PathTargetInput
        committed={targeting.path}
        folders={folders}
        isFetching={tree.isFetching}
        placeholder={intl.formatMessage(messages.placeholder)}
        onCommit={commit}
      />
    </IconField>
  );
}
